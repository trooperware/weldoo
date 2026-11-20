/* eslint-disable @typescript-eslint/no-require-imports -- Actual Saved APIs and RLS against disposable PostgreSQL. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(name,...args){return resolve.call(this,name.startsWith('@/')?root+'/src/'+name.slice(2):name,...args)};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
let client;Module._load=function(name,...args){if(name==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>client};return load.call(this,name,...args)};
(async()=>{
 const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb(),{db,ids}=r;
 try{
  await db.exec(fs.readFileSync('src/db/migrations/0036_feed_reposts.sql','utf8'));
  const {getProfileActivityPage}=require(root+'/src/lib/activity/queries.ts'),{POST,DELETE}=require(root+'/src/app/api/feed/posts/[postId]/save/route.ts');
  const posts=[];
  for(let i=0;i<13;i++){
   const id='55000000-0000-4000-8000-'+String(i+1).padStart(12,'0');posts.push(id);
   await db.query("insert into posts(id,author_profile_id,body,status)values($1,$2,$3,$4)",[id,ids.connected,'Saved original '+i,'published']);
  }
  const originalClient=r.client; r.client=(...args)=>{const value=originalClient(...args),from=value.from;value.from=(table)=>{const query=from(table),then=query.then;query.then=(resolve)=>then.call(query,resolve,e=>resolve({data:null,error:{code:e.code,message:e.message}}));return query;};return value;};
  const context=id=>({params:Promise.resolve({postId:id})});
  for(const role of ['professional','company','training_provider']){
   const owner=ids[role];client=r.client(owner);
   for(const postId of posts){const response=await POST(new Request('https://local.example',{method:'POST'}),context(postId));assert.equal(response.status,200,await response.text());}
   assert.equal((await POST(new Request('https://local.example',{method:'POST'}),context(posts[0]))).status,200);
   await r.as(ids.connected,"update posts set status='archived' where id=$1",[posts[12]]);
   let first=await getProfileActivityPage(client,owner,'saved',1),second=await getProfileActivityPage(client,owner,'saved',2);
   assert.equal(first.items.length,10);assert.equal(second.items.length,2);assert.equal(first.hasNextPage,true);assert.equal(second.hasNextPage,false);
   assert.equal(new Set([...first.items,...second.items].map(item=>item.feed.post.id)).size,12);
   assert.ok(first.items.every(item=>item.feed.isSaved&&item.feed.post.author_profile_id===ids.connected&&item.feed.post.status==='published'));
   client=r.client(ids.other);await assert.rejects(()=>getProfileActivityPage(client,owner,'saved',1),e=>e.status===403);
   assert.equal((await DELETE(new Request('https://local.example',{method:'DELETE'}),context(posts[0]))).status,200);
   client=r.client(owner);first=await getProfileActivityPage(client,owner,'saved',1);second=await getProfileActivityPage(client,owner,'saved',2);assert.equal(first.items.length+second.items.length,12,'another viewer cannot remove owner save');
   for(const postId of posts)assert.equal((await DELETE(new Request('https://local.example',{method:'DELETE'}),context(postId))).status,200);
   assert.equal((await getProfileActivityPage(client,owner,'saved',1)).items.length,0);
   await r.as(ids.connected,"update posts set status='published' where id=$1",[posts[12]]);
  }
  client=r.client(null);assert.equal((await POST(new Request('https://local.example',{method:'POST'}),context(posts[0]))).status,401);
  assert.equal((await DELETE(new Request('https://local.example',{method:'DELETE'}),context(posts[0]))).status,401);
  assert.equal((await r.as(ids.connected,'select count(*)::int n from posts')).rows[0].n,13);
  console.log('PASS Saved for three roles: actual save/remove APIs, idempotency, published parents, stable 10/2 paging, owner-only access/removal, signed-out rejection, empty state, originals retained.');
 }finally{await r.idle();await db.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
