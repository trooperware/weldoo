/* eslint-disable @typescript-eslint/no-require-imports -- Real PostgreSQL, RPC, route and shared feed hydration in a disposable database. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript'),root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let activeClient;Module._load=function(n,...a){if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>activeClient};return load.call(this,n,...a)};
(async()=>{
 const r=await require('./test-support/events-db.cjs').createEventsDb(),{db,ids}=r;
 try{
  await db.exec(fs.readFileSync('src/db/migrations/0043_event_feed_sharing_v23.sql','utf8'));
  const client=actor=>{const c=r.client(actor);return {...c,rpc(n,a){if(n!=='share_event_to_feed')return c.rpc(n,a);return r.as(actor,'select public.share_event_to_feed($1,$2,$3) id',[a.target_event_id,a.request_post_id,a.thoughts]).then(x=>({data:x.rows[0].id,error:null})).catch(e=>({data:null,error:{code:e.code,message:e.message}}));}};};
  const {POST}=require(root+'/src/app/api/events/[courseEventId]/feed/route.ts'),{hydrateFeedPosts}=require(root+'/src/lib/feed/queries.ts');
  const request=(actor,requestId,thoughts='',event=ids.event,extra={})=>{activeClient=client(actor);return POST(new Request('https://local.example/api/events/'+event+'/feed',{method:'POST',headers:{'Content-Type':'application/json',...(actor?{'X-Weldoo-Viewer':actor}:{})},body:JSON.stringify({requestId,thoughts,...extra})}),{params:Promise.resolve({courseEventId:event})});};
  const id=n=>'77000000-0000-4000-8000-'+String(n).padStart(12,'0');
  process.env.WELDOO_EVENT_FEED_SHARING_V23_ENABLED='false';assert.equal((await request(ids.professional,id(1))).status,503);
  process.env.WELDOO_EVENT_FEED_SHARING_V23_ENABLED='true';
  for(const [i,actor]of [ids.professional,ids.company,ids.training_provider].entries()){
   const post=id(i+1);assert.equal((await request(actor,post,i?'My thoughts':'')).status,200);assert.equal((await request(actor,post,'Changed retry text')).status,200);
   const rows=(await r.as(actor,'select * from posts where id=$1',[post])).rows;assert.equal(rows.length,1);assert.equal(rows[0].body,i?'My thoughts':' ');
   const [hydrated]=await hydrateFeedPosts(client(actor),rows,actor);assert.equal(hydrated.sharedEvent.event.id,ids.event);assert.equal(hydrated.sharedEvent.event.title,'Published welding event');
  }
  assert.equal((await request(null,id(4))).status,401);assert.equal((await request(ids.inactive,id(4))).status,403);assert.equal((await request(ids.professional,id(4),'',ids.draftEvent)).status,404);
  assert.equal((await request(ids.professional,id(4),'',ids.course)).status,404);
  assert.equal((await request(ids.professional,id(4),'x'.repeat(5001))).status,400);assert.equal((await request(ids.professional,id(4),'',ids.event,{extra:true})).status,400);
  const count=await db.query('select count(*)::int n from post_event_shares');assert.equal(count.rows[0].n,3);
  await assert.rejects(()=>r.as(ids.company,'insert into post_event_shares(post_id,event_id)values($1,$2)',[id(1),ids.event]));
  assert.equal((await request(ids.company,id(1))).status,409);
  await r.as(ids.professional,"insert into posts(id,author_profile_id,body,status)values($1,$2,'Existing','published')",[id(8),ids.professional]);assert.equal((await request(ids.professional,id(8),'Existing')).status,409);
  const rows=(await r.as(ids.professional,'select * from posts where id=$1',[id(1)])).rows;
  await r.as(ids.training_provider,"update course_events set status='draft' where id=$1",[ids.event]);
  assert.equal((await hydrateFeedPosts(client(ids.professional),rows,ids.professional))[0].sharedEvent.event,null);
  assert.equal((await request(ids.professional,id(9))).status,404);assert.equal((await db.query('select count(*)::int n from posts where id=$1',[id(9)])).rows[0].n,0);
  await r.as(ids.professional,'delete from posts where id=$1',[id(1)]);assert.equal((await r.as(null,'select * from post_event_shares where post_id=$1',[id(1)])).rows.length,0);
  const checks=await r.as(null,fs.readFileSync('src/db/checks/0043_event_feed_sharing_preflight.sql','utf8'));assert.ok(checks.rows.every(row=>row.passed));
  console.log('PASS shared Event: three roles, optional commentary, idempotent retry without overwrites, original live card in Home/Activity hydration, published event only, no course/draft/foreign share, invalid input, flag gate, withdrawal and deletion cleanup.');
 }finally{delete process.env.WELDOO_EVENT_FEED_SHARING_V23_ENABLED;await r.idle();await db.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
