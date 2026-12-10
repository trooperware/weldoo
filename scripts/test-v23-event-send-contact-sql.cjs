/* eslint-disable @typescript-eslint/no-require-imports -- Real event send route, private contacts, messages and RLS in disposable PostgreSQL. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript'),root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let activeClient;Module._load=function(n,...a){
 if(n==='@/lib/time/request-zone')return {requestZone:async()=> 'UTC'};
 if(n==='@/components/app/viewer-zone')return {useViewerZone:()=> 'UTC'};
 if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>activeClient};return load.call(this,n,...a)};
(async()=>{
 const r=await require('./test-support/events-db.cjs').createEventsDb(),{db,ids}=r;
 try{
  for(const f of ['0019_network_mutual_connections.sql','0020_direct_message_continuity.sql','0021_network_mutual_member_identity.sql'])await db.exec(fs.readFileSync('src/db/migrations/'+f,'utf8'));
  const route=require(root+'/src/app/api/events/[courseEventId]/contacts/route.ts'),{getMessagesInbox}=require(root+'/src/lib/messages/queries.ts');
  const ctx=(event=ids.event)=>({params:Promise.resolve({courseEventId:event})});
  const post=(targets,event=ids.event,viewer)=>route.POST(new Request('https://local.example/api',{method:'POST',headers:{'Content-Type':'application/json',...(viewer?{'X-Weldoo-Viewer':viewer}:{})},body:JSON.stringify({recipients:targets})}),ctx(event));
  for(const actor of [ids.professional,ids.company,ids.training_provider]){
   activeClient=r.client(actor);const response=await route.GET(new Request('http://local/api?q=connected'),ctx());assert.equal(response.headers.get('cache-control'),'private, no-store');assert.equal((await response.json()).members.length,1);
   const sent=await (await post([ids.connected],ids.event,actor)).json();assert.equal(sent.results[0].state,'sent');
   const inbox=await getMessagesInbox(r.client(ids.connected),ids.connected);assert.ok(inbox.flatMap(c=>c.messages).some(m=>m.sender_profile_id===actor&&m.body.startsWith('📅 Published welding event')));
  }
  activeClient=r.client(ids.professional);const before=(await r.as(ids.professional,'select count(*)::int n from messages')).rows[0].n;
  for(const targets of [[],[ids.pending],[ids.rejected],[ids.inactive],[ids.professional],[ids.connected,ids.pending],[ids.connected,ids.connected]])assert.ok((await post(targets)).status>=400);
  assert.equal((await post([ids.connected],ids.event,ids.company)).status,409);
  for(const event of [ids.course,ids.draftEvent,'bad'])assert.ok((await post([ids.connected],event)).status>=400);
  for(const query of ['q=a&q=b','page=1&page=2','page=0','page=1001','q='+('x'.repeat(81))])assert.equal((await route.GET(new Request('http://local/api?'+query),ctx())).status,400);
  assert.equal((await r.as(ids.professional,'select count(*)::int n from messages')).rows[0].n,before);
  activeClient=r.client(null);assert.equal((await post([ids.connected])).status,401);activeClient=r.client(ids.inactive);assert.equal((await post([ids.connected])).status,403);
  activeClient=r.client(ids.professional);const multi=await (await post([ids.connected,ids.company])).json();assert.ok(multi.results.every(x=>x.state==='sent'));
  let attempts=0;activeClient.rpc=()=>({single(){attempts++;return Promise.resolve({data:null,error:{code:'XX000'}});}});
  const unknown=await (await post([ids.connected,ids.company])).json();assert.deepEqual(unknown.results.map(x=>x.state),['unconfirmed','not_sent']);assert.equal(attempts,1);
  await db.exec('reset role');const extras=[];
  for(let i=0;i<21;i++){const id='66000000-0000-4000-8000-'+String(i).padStart(12,'0');extras.push(id);await db.query('insert into auth.users(id)values($1)',[id]);await db.query("insert into profiles(id,profile_type,status,display_name,onboarding_completed)values($1,'professional','active',$2,true)",[id,'Extra contact '+i]);await db.query("insert into connections(requester_profile_id,recipient_profile_id,status)values($1,$2,'accepted')",[ids.professional,id]);}
  activeClient=r.client(ids.professional);const first=await(await route.GET(new Request('http://local/api?q=Extra&page=1'),ctx())).json(),second=await(await route.GET(new Request('http://local/api?q=Extra&page=2'),ctx())).json();assert.equal(first.members.length,20);assert.equal(first.hasMore,true);assert.equal(second.members.length,1);assert.equal(second.hasMore,false);assert.equal((await post(extras.slice(0,9))).status,400);
  console.log('PASS event contact send: three roles and recipient inbox text, accepted contacts only, 20/1 paging, search/privacy, multi-select, no sends on invalid targets or session changes, no courses/drafts, max-eight limit, unconfirmed delivery stops remaining targets without retry.');
 }finally{await r.idle();await db.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
