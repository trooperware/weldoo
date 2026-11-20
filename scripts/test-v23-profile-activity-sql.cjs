/* eslint-disable @typescript-eslint/no-require-imports -- Public/private activity and actual API against disposable PostgreSQL/RLS. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(name,...args){return resolve.call(this,name.startsWith('@/')?root+'/src/'+name.slice(2):name,...args)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let activeClient;
Module._load=function(name,...args){if(name==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>activeClient};return load.call(this,name,...args)};
(async()=>{
 const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb(),{db,ids}=r;
 try{
  await db.exec(fs.readFileSync('src/db/migrations/0036_feed_reposts.sql','utf8'));
  const {getProfileActivityPage,getPublicActivityFilters}=require(root+'/src/lib/activity/queries.ts');
  const {GET}=require(root+'/src/app/api/profile/activity/route.ts');
  const parent='55000000-0000-4000-8000-000000000010',hidden='55000000-0000-4000-8000-000000000011';
  await db.query("insert into posts(id,author_profile_id,body,status)values($1,$3,'Public original','published'),($2,$3,'Hidden original','archived')",[parent,hidden,ids.connected]);
  for(const role of ['professional','company','training_provider']){
   await db.exec('reset role');
   const owner=ids[role];
   await db.query("insert into posts(author_profile_id,body,status)select $1,'Visible owner post '||i,'published' from generate_series(1,12)i",[owner]);
   await db.query("insert into posts(author_profile_id,body,status)values($1,'Private archived post','archived')",[owner]);
   await db.query("insert into comments(post_id,author_profile_id,body,status)values($1,$3,'Visible target comment','published'),($2,$3,'Hidden target comment','published'),($1,$3,'Removed comment','archived')",[parent,hidden,owner]);
   await db.query("insert into likes(post_id,profile_id)values($1,$3),($2,$3)",[parent,hidden,owner]);
   await db.query("insert into saved_items(item_type,post_id,profile_id)values('post',$1,$2)",[parent,owner]);
   for(const viewer of [null,ids.other]){
    const client=r.client(viewer);
    const posts=await getProfileActivityPage(client,owner,'posts',1),second=await getProfileActivityPage(client,owner,'posts',2);
    assert.equal(posts.ownerId,owner);assert.equal(posts.items.length,10);assert.equal(second.items.length,2);assert.ok(posts.items.every(item=>item.feed.post.author_profile_id===owner&&!item.feed.canManage));assert.equal(new Set([...posts.items,...second.items].map(item=>item.id)).size,12);
    const comments=await getProfileActivityPage(client,owner,'comments',1);assert.equal(comments.items.length,1);assert.equal(comments.items[0].comment,'Visible target comment');
    const reactions=await getProfileActivityPage(client,owner,'reactions',1);assert.equal(reactions.items.length,1);assert.equal(reactions.items[0].feed.isLiked,false);assert.equal(reactions.items[0].feed.isSaved,false);
    assert.deepEqual(await getPublicActivityFilters(client,owner),['posts','comments','reactions']);
    await assert.rejects(()=>getProfileActivityPage(client,owner,'saved',1),error=>error.status===403);
    activeClient=client;const denied=await GET(new Request('https://local.example/api/profile/activity?'+new URLSearchParams({targetId:owner,filter:'saved'})));assert.equal(denied.status,403);
   }
   activeClient=r.client(owner);const own=await GET(new Request('https://local.example/api/profile/activity?'+new URLSearchParams({targetId:owner,filter:'saved'})));assert.equal(own.status,200);assert.equal(own.headers.get('cache-control'),'private, no-store');assert.equal((await own.json()).items.length,1);
  }
  for(const owner of [ids.professional,ids.company,ids.training_provider]){
   await r.as(owner,'delete from likes where profile_id=$1',[owner]);
   assert.deepEqual(await getPublicActivityFilters(r.client(null),owner),['posts','comments']);
   await r.as(owner,"update comments set status='archived' where author_profile_id=$1",[owner]);
   assert.deepEqual(await getPublicActivityFilters(r.client(ids.other),owner),['posts']);
   await r.as(owner,'insert into likes(post_id,profile_id)values($1,$2)',[parent,owner]);
   assert.deepEqual(await getPublicActivityFilters(r.client(null),owner),['posts','reactions']);
  }
  assert.deepEqual(await getPublicActivityFilters(r.client(null),ids.pending),['posts']);
  assert.equal(await getProfileActivityPage(r.client(null),ids.inactive,'posts',1),null);
  activeClient=r.client(ids.other);
  for(const query of ['targetId=bad','targetId='+ids.professional+'&targetId='+ids.other,'targetId='+ids.professional+'&filter=saved&filter=posts','targetId='+ids.professional+'&page=0'])assert.equal((await GET(new Request('https://local.example/api/profile/activity?'+query))).status,400);
  await assert.rejects(()=>getProfileActivityPage(r.client(ids.other,{failTable:'comments'}),ids.professional,'comments',1));
  console.log('PASS three roles: public posts/comments/reactions with published parents, stable 10/2 paging, viewer permissions, dynamic categories, Saved denied to guest/other including actual API, owner Saved and no-store, inactive/invalid/failure handling.');
 }finally{await r.idle();await db.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
