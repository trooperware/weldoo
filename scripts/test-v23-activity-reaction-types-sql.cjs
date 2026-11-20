/* eslint-disable @typescript-eslint/no-require-imports -- Typed reactions and existing Like API on disposable PostgreSQL only. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(name,...args){return resolve.call(this,name.startsWith('@/')?root+'/src/'+name.slice(2):name,...args)};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
let activeClient;Module._load=function(name,...args){if(name==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>activeClient};if(name==='@/lib/notifications/events')return{publishNotificationEvent:async()=>undefined};return load.call(this,name,...args)};
(async()=>{
 const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb(),{db,ids}=r;
 try{
  await db.exec(fs.readFileSync('src/db/migrations/0036_feed_reposts.sql','utf8'));
  const post=index=>'55000000-0000-4000-8000-'+String(index).padStart(12,'0'),emojis=['👍','👏','💡','🔥'];
  for(let index=1;index<=4;index++)await db.query("insert into posts(id,author_profile_id,body,status)values($1,$2,'Original reaction target','published')",[post(index),ids.connected]);
  await db.query('insert into likes(post_id,profile_id)values($1,$2)',[post(1),ids.professional]);
  await db.exec(fs.readFileSync('src/db/migrations/0042_activity_reaction_types_v23.sql','utf8'));
  process.env.WELDOO_ACTIVITY_REACTIONS_V23_ENABLED='true';
  const {getProfileActivityPage}=require(root+'/src/lib/activity/queries.ts'),{POST,DELETE}=require(root+'/src/app/api/feed/posts/[postId]/like/route.ts');
  for(const role of ['professional','company','training_provider']){
   const owner=ids[role];
   for(let index=1;index<=4;index++)if(role!=='professional'||index!==1)await r.as(owner,'insert into likes(post_id,profile_id,reaction_emoji)values($1,$2,$3)',[post(index),owner,emojis[index-1]]);
   const result=await getProfileActivityPage(r.client(ids.other),owner,'reactions',1);assert.equal(result.items.length,4);assert.deepEqual(new Set(result.items.map(item=>item.reaction)),new Set(emojis));assert.ok(result.items.every(item=>!item.feed.isLiked&&item.feed.post.author_profile_id===ids.connected));
  }
  const log=[];process.env.WELDOO_ACTIVITY_REACTIONS_V23_ENABLED='false';let result=await getProfileActivityPage(r.client(ids.other,{log}),ids.professional,'reactions',1);assert.ok(result.items.every(item=>item.reaction==='👍'));assert.ok(log.filter(query=>query.table==='likes').every(query=>!query.select.includes('reaction_emoji')));
  process.env.WELDOO_ACTIVITY_REACTIONS_V23_ENABLED='true';activeClient=r.client(ids.professional);const context={params:Promise.resolve({postId:post(4)})};
  assert.equal((await DELETE(new Request('https://local.example',{method:'DELETE'}),context)).status,200);
  result=await getProfileActivityPage(activeClient,ids.professional,'reactions',1);assert.equal(result.items.length,3);assert.ok(!result.items.some(item=>item.feed.post.id===post(4)));
  assert.equal((await getProfileActivityPage(r.client(ids.other),ids.company,'reactions',1)).items.length,4);
  await assert.rejects(()=>r.as(ids.professional,'insert into likes(post_id,profile_id,reaction_emoji)values($1,$2,$3)',[post(4),ids.professional,'😂']),error=>error.code==='23514');
  assert.equal((await POST(new Request('https://local.example',{method:'POST'}),context)).status,200);
  result=await getProfileActivityPage(activeClient,ids.professional,'reactions',1);assert.equal(result.items.find(item=>item.feed.post.id===post(4)).reaction,'👍');
  await assert.rejects(()=>r.as(ids.other,'insert into likes(post_id,profile_id,reaction_emoji)values($1,$2,$3)',[post(4),ids.professional,'🔥']),error=>error.code==='42501');
  console.log('PASS four exact symbols for three roles, historical Like default, legacy rollout query compatibility, original identity/viewer permission, real Unlike removes only own action, Like restores 👍, enum and ownership constraints.');
 }finally{await r.idle();await db.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
