/* eslint-disable @typescript-eslint/no-require-imports -- Real migration, RLS and publishing handlers in disposable PostgreSQL; no PRO writes. */
const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),ts=require('typescript'),root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let current;Module._load=function(n,...a){if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>current};return load.call(this,n,...a)};
(async()=>{
 const r=await require('./test-support/messages-db.cjs').createMessagesDb(),{db,ids}=r;const assets=new Map();
 try{
 await db.exec("create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,metadata jsonb,unique(bucket_id,name));alter table storage.objects enable row level security;create function storage.foldername(text) returns text[] language sql immutable as $$select string_to_array($1,'/')$$;grant usage on schema storage to anon,authenticated;grant select,insert,delete,update on storage.objects to authenticated;grant select on storage.objects to anon;grant select on storage.buckets to anon,authenticated;");
 await db.exec(fs.readFileSync('src/db/migrations/0036_feed_reposts.sql','utf8'));
 await db.exec(fs.readFileSync('src/db/migrations/0071_feed_video_v23.sql','utf8'));
 const {POST}=require(root+'/src/app/api/feed/posts/route.ts'),{PATCH,DELETE}=require(root+'/src/app/api/feed/posts/[postId]/route.ts'),{GET}=require(root+'/src/app/api/feed/video/route.ts');
 const {hydrateFeedPosts}=require(root+'/src/lib/feed/queries.ts');
 // The route verifies the MP4 container signature. The optional playback server needs a complete clip.
 const clip='../.tmp/torch-auth-validation/test-video.mp4';
 const bytes=process.env.FEED_VIDEO_REVIEW_SERVER==='true'||fs.existsSync(clip)
  ? fs.readFileSync(clip)
  : Buffer.from('000000186674797069736f6d0000020069736f6d6d703432','hex');
 function client(actor){return {...r.client(actor),storage:{from(bucket){assert.equal(bucket,'post-videos');return {
 async info(path){const row=(await r.as(actor,"select metadata from storage.objects where bucket_id=$1 and name=$2",[bucket,path])).rows[0];return row?{data:{size:row.metadata.size,contentType:row.metadata.mimetype},error:null}:{data:null,error:{message:'not found'}}},
 async download(path){const row=(await r.as(actor,"select name from storage.objects where bucket_id=$1 and name=$2",[bucket,path])).rows[0];return row?{data:new Blob([assets.get(path)]),error:null}:{data:null,error:{message:'not found'}}},
 async createSignedUrl(path){const row=(await r.as(actor,"select name from storage.objects where bucket_id=$1 and name=$2",[bucket,path])).rows[0];return row?{data:{signedUrl:'https://local.example/media/'+path+'?signed=1'},error:null}:{data:null,error:{message:'not found'}}},
 async remove(paths){for(const p of paths)await r.as(actor,"delete from storage.objects where bucket_id=$1 and name=$2",[bucket,p]);return{data:[],error:null}}
 }}}};}
 const id=n=>'81000000-0000-4000-8000-'+String(n).padStart(12,'0');
 async function upload(actor,n,{mime='video/mp4',size=bytes.length,body=bytes}={}){const path=actor+'/'+id(n)+'.mp4';await r.as(actor,"insert into storage.objects(bucket_id,name,metadata)values('post-videos',$1,$2::jsonb)",[path,JSON.stringify({mimetype:mime,size})]);assets.set(path,body);return path;}
 function req(path,body='',images=[]){const form=new FormData();form.set('body',body);form.set('imageUrls',JSON.stringify(images));if(path)form.set('videoPath',path);return new Request('https://local.example/api/feed/posts',{method:'POST',body:form});}
 process.env.WELDOO_FEED_VIDEO_V23_ENABLED='true';
 for(const [n,actor]of [ids.professional,ids.company,ids.training_provider].entries()){
  const path=await upload(actor,n+1);current=client(actor);assert.equal((await POST(req(path,n?'Optional text':''))).status,200);assert.equal((await POST(req(path,'Retry'))).status,200);
  const rows=(await r.as(actor,'select * from posts where id=$1',[id(n+1)])).rows;assert.equal(rows.length,1);assert.equal(rows[0].video_path,path);const hydrated=await hydrateFeedPosts(current,rows,actor);assert.equal(hydrated[0].post.video_path,path);
  current=client(null);const response=await GET(new Request('https://local.example/api/feed/video?path='+encodeURIComponent(path)));assert.equal(response.status,307);assert.equal(response.headers.get('cache-control'),'private, no-store');
  current=client(actor);await current.storage.from('post-videos').remove([path]);assert.equal((await r.as(actor,"select name from storage.objects where name=$1",[path])).rows.length,1,'referenced object cannot be removed');
 }
 const {loadSharedPostPreviews}=require(root+'/src/lib/messages/shared-post-preview.ts');
 const refs=await loadSharedPostPreviews(client(ids.company),[id(1)]);assert.equal(refs.get(id(1)).videoPath,ids.professional+'/'+id(1)+'.mp4');
 const rep=(await r.as(ids.company,"select public.create_feed_repost($1,'Video repost') id",[id(1)])).rows[0].id;
 const repRows=(await r.as(ids.company,'select * from posts where id=$1',[rep])).rows;
 assert.equal((await hydrateFeedPosts(client(ids.company),repRows,ids.company))[0].repost.original.post.video_path,ids.professional+'/'+id(1)+'.mp4');
 current=client(ids.other);assert.equal((await POST(req(ids.professional+'/'+id(1)+'.mp4'))).status,400);
 current=client(null);assert.equal((await POST(req(ids.professional+'/'+id(1)+'.mp4'))).status,401);
 current=client(ids.inactive);assert.equal((await POST(req(ids.inactive+'/'+id(1)+'.mp4'))).status,403);
 await assert.rejects(()=>upload(ids.inactive,8));
 current=client(ids.professional);assert.equal((await POST(req(ids.professional+'/'+id(1)+'.mp4','',['https://example.com/photo.jpg']))).status,400);
 const big=await upload(ids.professional,9,{size:10485761});assert.equal((await POST(req(big))).status,400);
 const fake=await upload(ids.professional,10,{body:Buffer.from('This is not a video file.'),size:25});assert.equal((await POST(req(fake))).status,400);
 const orphan=await upload(ids.professional,11);current=client(ids.other);assert.equal((await GET(new Request('https://local.example/api/feed/video?path='+encodeURIComponent(orphan)))).status,404);
 current=client(ids.professional);const edit=req(ids.professional+'/'+id(1)+'.mp4','Edited caption');assert.equal((await PATCH(edit,{params:Promise.resolve({postId:id(1)})})).status,200);assert.equal((await r.as(ids.professional,'select video_path from posts where id=$1',[id(1)])).rows[0].video_path,ids.professional+'/'+id(1)+'.mp4');
 await r.as(ids.professional,"update posts set status='draft' where id=$1",[id(1)]);current=client(ids.other);assert.equal((await GET(new Request('https://local.example/api/feed/video?path='+encodeURIComponent(ids.professional+'/'+id(1)+'.mp4')))).status,404);
 current=client(ids.professional);assert.equal((await DELETE(new Request('https://local.example',{method:'DELETE'}),{params:Promise.resolve({postId:id(1)})})).status,200);assert.equal((await r.as(ids.professional,'select name from storage.objects where name=$1',[ids.professional+'/'+id(1)+'.mp4'])).rows.length,0);
 process.env.WELDOO_FEED_VIDEO_V23_ENABLED='false';assert.equal((await POST(req(orphan))).status,503);assert.equal((await GET(new Request('https://local.example/api/feed/video?path='+encodeURIComponent(orphan)))).status,404);
 await assert.rejects(()=>r.as(ids.other,"insert into posts(author_profile_id,body,video_path)values($1,'Foreign video',$2)",[ids.other,ids.company+'/'+id(2)+'.mp4']));
 const preflight=await db.query(fs.readFileSync('src/db/checks/0071_feed_video_preflight.sql','utf8'));assert.ok(preflight.rows.every(x=>x.passed));
 const bucket=(await db.query("select * from storage.buckets where id='post-videos'")).rows[0];assert.equal(bucket.public,false);assert.equal(Number(bucket.file_size_limit),10485760);
 console.log('PASS feed video: migration, three-role publication and hydration, optional caption, idempotent retry, signed playback, owner/path/active-profile checks, mixed media, size/signature rejection, private orphan/draft, caption editing, deletion cleanup and flag-off compatibility.');
 if(process.env.FEED_VIDEO_REVIEW_SERVER==='true') {process.env.WELDOO_FEED_VIDEO_V23_ENABLED='true';current=client(ids.professional);await require('./test-support/feed-video-review-server.cjs')({r,assets,client,POST,GET:async(request)=>{current=client(null);const result=await GET(request);current=client(ids.professional);if(result.status===307)return new Response(null,{status:307,headers:{Location:'http://127.0.0.1:5560/fixture/asset?path='+encodeURIComponent(new URL(request.url).searchParams.get('path'))}});return result;}});}
 }finally{delete process.env.WELDOO_FEED_VIDEO_V23_ENABLED;await r.idle();await db.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
