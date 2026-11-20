/* eslint-disable @typescript-eslint/no-require-imports -- Real event platform endpoints, queries and disposable PostgreSQL/RLS. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),crypto=require('node:crypto'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
let activeClient;
Module._load=function(n,...a){if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>activeClient};if(n==='@/lib/auth/session')return{get getAppShellIdentity(){return this.getAppShellAuth},getAppShellAuth:async()=>null};if(n==='@/components/app/app-shell')return{AppShell:({children})=>children};return load.call(this,n,...a)};
const expand=t=>typeof t?.type==='function'&&['EventAgendaSection','EventSpeakersSection','InfoRow'].includes(t.type.name)?t.type(t.props):t;
const nodes=t=>t!==expand(t)?nodes(expand(t)):t==null||typeof t!=='object'?[]:Array.isArray(t)?t.flatMap(nodes):[t,...nodes(t.props?.children)];
const text=t=>t!==expand(t)?text(expand(t)):t==null?'':typeof t==='string'||typeof t==='number'?String(t):Array.isArray(t)?t.map(text).join(' '):text(t.props?.children);
(async()=>{
 const r=await require('./test-support/events-db.cjs').createEventsDb(),{db,ids}=r;
 for(const file of ['0023_academy_management_access.sql','0027_event_address.sql','0028_event_platform.sql'])await db.exec(fs.readFileSync(root+'/src/db/migrations/'+file,'utf8'));
 const create=require(root+'/src/app/api/events/route.ts').POST,edit=require(root+'/src/app/api/training-provider/academy/route.ts').POST,patch=require(root+'/src/app/api/training-provider/academy/[courseEventId]/status/route.ts').PATCH;
 const {getPublishedAcademyItemById}=require(root+'/src/lib/academy/queries.ts'),{getTrainingProviderCourseEvents}=require(root+'/src/lib/academy/provider-management.ts');
 const page=require(root+'/src/app/(community)/events/[courseEventId]/page.tsx').default;
 const base={mode:'virtual',title:'E14 platform review',description:'A real local virtual event for explicit platform validation.',location:'Online',status:'draft'};
 const make=(extra={},id=crypto.randomUUID(),headers={})=>{const f=new FormData();for(const[k,v]of Object.entries({...base,...extra}))f.set(k,v);return new Request('http://local/events',{method:'POST',body:f,headers:{'X-Weldoo-Event-Request':id,...headers}})};
 const change=(id,extra={})=>{const f=new FormData();for(const[k,v]of Object.entries({courseEventId:id,type:'sector_event',title:base.title,description:base.description,location:'Online',status:'draft',...extra}))f.set(k,v);return new Request('http://local/management',{method:'POST',body:f})};
 const status=(id,action)=>patch(new Request('http://local/status',{method:'PATCH',body:JSON.stringify({action}),headers:{'Content-Type':'application/json'}}),{params:Promise.resolve({courseEventId:id})});
 const sql=async(q,p=[])=>{await r.idle();await db.exec('reset role');return db.query(q,p)};
 const row=async id=>(await sql('select * from public.course_events where id=$1',[id])).rows[0];
 try{
  process.env.WELDOO_EVENT_PLATFORM_V21_ENABLED='true';process.env.WELDOO_EVENTS_DISCOVERY_V21_ENABLED='true';process.env.WELDOO_EVENT_LOCATION_V21_ENABLED='true';
  for(const[actor,expected]of [[null,401],[ids.professional,403],[ids.company,403],[ids.inactive,403]]){activeClient=r.client(actor);assert.equal((await create(make())).status,expected)}
  activeClient=r.client(ids.training_provider);assert.equal((await create(make({},undefined,{'X-Weldoo-Viewer':ids.company}))).status,409);
  for(const platform of ['weldoo','Zoom','jitsi','<script>','x'.repeat(500)]){const res=await create(make({eventPlatform:platform}));assert.equal(res.status,400);assert.ok((await res.json()).errors.eventPlatform)}
  const repeated=await make().formData();repeated.append('eventPlatform','zoom');repeated.append('eventPlatform','meet');assert.equal((await create(new Request('http://local/events',{method:'POST',body:repeated,headers:{'X-Weldoo-Event-Request':crypto.randomUUID()}}))).status,400);
  for(const url of ['javascript:alert(1)','https://user:pass@example.test/a','https://example.test/a b','https://example.test/a\nb'])assert.equal((await create(make({eventPlatform:'zoom',onlineUrl:url}))).status,400);
  assert.equal((await create(make({mode:'in_person',location:'Girona',eventPlatform:'zoom'}))).status,400);
  assert.equal((await edit(change('',{type:'webinar',eventPlatform:'zoom',onlineUrl:'https://example.test/a'}))).status,400);
  const id=crypto.randomUUID(),created=await create(make({eventPlatform:' zoom '},id));assert.equal(created.status,200);assert.equal((await row(id)).event_platform,'zoom');assert.equal((await row(id)).online_url,null);
  activeClient=r.client(null);assert.equal(await getPublishedAcademyItemById(activeClient,id,{eventPlatform:true}),null);
  activeClient=r.client(ids.training_provider);assert.equal((await status(id,'publish')).status,400);
  assert.equal((await edit(change(id,{eventPlatform:'zoom',status:'published'}))).status,400);
  const own=await getTrainingProviderCourseEvents(activeClient,ids.providerEntity);assert.equal(own.find(x=>x.id===id).event_platform,'zoom');
  activeClient=r.client(ids.other);assert.equal((await edit(change(id,{eventPlatform:'meet'}))).status,403);assert.equal((await r.as(ids.other,'update public.course_events set event_platform=$2 where id=$1 returning id',[id,'meet'])).rows.length,0);await sql("insert into public.training_providers(id,owner_profile_id,name)values($1,$2,'Another centre')",['22000000-0000-4000-8000-000000000007',ids.other]);await sql("update public.profiles set profile_type='training_provider' where id=$1",[ids.other]);assert.equal((await edit(change(id,{eventPlatform:'meet'}))).status,404);
  activeClient=r.client(ids.training_provider);
  assert.equal((await edit(change(id,{onlineUrl:'https://example.test/existing?x=1&y=2'}))).status,200);assert.equal((await row(id)).event_platform,'zoom');
  for(const platform of ['zoom','meet','teams','other']){assert.equal((await edit(change(id,{eventPlatform:platform,onlineUrl:'https://example.test/existing?x=1&y=2'}))).status,200);assert.equal((await row(id)).event_platform,platform)}
  assert.equal((await edit(change(id,{eventPlatform:'meet',onlineUrl:'https://example.test/existing?x=1&y=2',status:'published'}))).status,200);
  activeClient=r.client(null);const detail=await getPublishedAcademyItemById(activeClient,id,{eventPlatform:true});assert.equal(detail.event_platform,'meet');const genericLog=[];await getPublishedAcademyItemById(r.client(null,{log:genericLog}),id);assert.ok(genericLog.every(q=>!q.select?.includes('event_platform')));
  let tree=await page({params:Promise.resolve({courseEventId:id}),searchParams:Promise.resolve({})});assert.ok(!nodes(tree).some(n=>n.type==='a'&&text(n).trim()==='Open Google Meet event link'));assert.equal(detail.event_platform,'meet');assert.ok(detail.online_url);
  activeClient=r.client(ids.training_provider);assert.equal((await edit(change(id,{onlineUrl:'',status:'published'}))).status,400);const retried=await create(make({eventPlatform:'teams'},id));assert.equal(retried.status,200);assert.equal((await row(id)).event_platform,'meet');
  assert.equal((await edit(change(id,{eventPlatform:'',onlineUrl:'https://example.test/existing'}))).status,200);assert.equal((await row(id)).event_platform,null);assert.equal((await row(id)).online_url,'https://example.test/existing');
  assert.equal((await edit(change(id,{eventPlatform:'teams',onlineUrl:'https://example.test/teams'}))).status,200);
  assert.equal((await edit(change(id,{location:'Centre Hall',onlineUrl:'',eventAddress:'Street 12',eventCity:'Girona',eventCountry:'ES'}))).status,200);assert.equal((await row(id)).event_platform,null);assert.equal((await row(id)).event_address,'Street 12');
  assert.equal((await edit(change(id,{eventPlatform:'other',eventAddress:'',onlineUrl:'HTTPS://example.test/a',status:'published'}))).status,200);assert.equal((await row(id)).online_url,'HTTPS://example.test/a');assert.equal((await row(id)).event_address,null);
  for(const extra of ["event_platform='weldoo'","event_platform='Zoom'","event_platform='meet',type='webinar'","event_platform='meet',location='Hall',online_url=null","event_platform='meet',online_url='javascript:alert(1)'","event_platform='meet',online_url='https://user:pass@example.test/a'","event_platform='meet',online_url=null"]){await assert.rejects(sql('update public.course_events set '+extra+' where id=$1',[id]),/course_events_platform_check/)}
  assert.equal((await status(id,'archive')).status,200);activeClient=r.client(null);assert.equal(await getPublishedAcademyItemById(activeClient,id,{eventPlatform:true}),null);
  activeClient=r.client(ids.training_provider,{failTable:'course_events'});assert.equal((await edit(change(id,{eventPlatform:'teams',onlineUrl:'https://example.test/a'}))).status,503);assert.equal((await row(id)).event_platform,'other');
  activeClient=r.client(ids.training_provider);assert.equal((await edit(change(id,{eventPlatform:'teams',onlineUrl:'https://example.test/a'}))).status,200);
  process.env.WELDOO_EVENT_PLATFORM_V21_ENABLED='false';assert.equal((await create(make({eventPlatform:'zoom'}))).status,400);assert.equal((await edit(change(id,{eventPlatform:'zoom'}))).status,400);assert.equal((await edit(change(id,{onlineUrl:'https://example.test/legacy'}))).status,200);assert.equal((await row(id)).event_platform,'teams');
  const readLog=[];await getTrainingProviderCourseEvents(r.client(ids.training_provider,{log:readLog}),ids.providerEntity);assert.ok(readLog.every(q=>!q.select?.includes('event_platform')));
  const checks=await sql(fs.readFileSync(root+'/src/db/checks/0028_event_platform_preflight.sql','utf8'));assert.equal(checks.rows.length,4);assert.ok(checks.rows.every(x=>x.passed));
  console.log('PASS E14 platform catalogue, URLs, session/roles, SQL/RLS, draft/publish/archive, preservation/clear, physical conversion, detail and feature flag');
 }finally{for(const key of ['WELDOO_EVENT_PLATFORM_V21_ENABLED','WELDOO_EVENTS_DISCOVERY_V21_ENABLED','WELDOO_EVENT_LOCATION_V21_ENABLED'])delete process.env[key];await r.idle();await db.close()}
 const old=await require('./test-support/messages-db.cjs').createMessagesDb();
 try{await old.db.exec(fs.readFileSync(root+'/src/db/migrations/0023_academy_management_access.sql','utf8'));await old.db.exec(fs.readFileSync(root+'/src/db/migrations/0028_event_platform.sql','utf8'));process.env.WELDOO_EVENT_PLATFORM_V21_ENABLED='true';activeClient=old.client(old.ids.training_provider);const res=await create(make({eventPlatform:'other',onlineUrl:'https://example.test/base',status:'published',startDate:'2026-11-01'}));assert.equal(res.status,200);const id=(await res.json()).courseEventId;assert.equal((await getPublishedAcademyItemById(old.client(null),id,{eventPlatform:true})).event_platform,'other');console.log('PASS E14 independent of optional 0022/0024/0025/0026/0027 migrations');}finally{delete process.env.WELDOO_EVENT_PLATFORM_V21_ENABLED;await old.idle();await old.db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
