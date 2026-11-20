/* eslint-disable @typescript-eslint/no-require-imports -- Real edit/delete APIs and refreshed Comments on disposable PostgreSQL only. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(name,...args){return resolve.call(this,name.startsWith('@/')?root+'/src/'+name.slice(2):name,...args)};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
let client;Module._load=function(name,...args){if(name==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>client};return load.call(this,name,...args)};
(async()=>{
 const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb(),{db,ids}=r;
 try{
  await db.exec(fs.readFileSync('src/db/migrations/0036_feed_reposts.sql','utf8'));
  const post='55000000-0000-4000-8000-000000000001',first='66000000-0000-4000-8000-000000000001',second='66000000-0000-4000-8000-000000000002';
  await db.query("insert into posts(id,author_profile_id,body,status)values($1,$2,'Original body','published')",[post,ids.connected]);
  await db.query("insert into comments(id,post_id,author_profile_id,body,status,created_at)values($1,$3,$4,'First own comment','published','2026-10-22'),($2,$3,$4,'Second own comment','published','2026-10-21')",[first,second,post,ids.professional]);
  const {getProfileActivityPage}=require(root+'/src/lib/activity/queries.ts'),{PATCH,DELETE}=require(root+'/src/app/api/feed/comments/[commentId]/route.ts');
  client=r.client(ids.professional);let result=await getProfileActivityPage(client,ids.professional,'comments',1);assert.equal(result.items.length,2);assert.equal(result.items[0].feed.post.author_profile_id,ids.connected);
  const form=new FormData();form.set('body','Updated own comment\nSecond line');const context={params:Promise.resolve({commentId:first})};
  assert.equal((await PATCH(new Request('https://local.example',{method:'PATCH',body:form}),context)).status,200);
  result=await getProfileActivityPage(client,ids.professional,'comments',1);assert.equal(result.items[0].comment.replaceAll('\r\n','\n'),'Updated own comment\nSecond line');assert.equal(result.items[0].feed.commentCount,2);
  client=r.client(ids.other);assert.equal((await DELETE(new Request('https://local.example',{method:'DELETE'}),context)).status,403);
  client=r.client(ids.professional);assert.equal((await DELETE(new Request('https://local.example',{method:'DELETE'}),context)).status,200);
  result=await getProfileActivityPage(client,ids.professional,'comments',1);assert.equal(result.items.length,1);assert.equal(result.items[0].id,second);assert.equal(result.items[0].feed.commentCount,1);assert.equal(result.items[0].feed.post.id,post);
  assert.equal((await DELETE(new Request('https://local.example',{method:'DELETE'}),{params:Promise.resolve({commentId:second})})).status,200);
  result=await getProfileActivityPage(client,ids.professional,'comments',1);assert.equal(result.items.length,0);
  assert.equal((await r.as(ids.professional,'select body from posts where id=$1',[post])).rows[0].body,'Original body');
  console.log('PASS actual own comment edit/delete → refreshed Comments, multiline text, original author/post retained, counts 2→1, foreign deletion denied by real APIs/RLS.');
 }finally{await r.idle();await db.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
