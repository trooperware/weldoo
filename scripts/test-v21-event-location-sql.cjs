/* eslint-disable @typescript-eslint/no-require-imports -- Actual event address endpoints, queries and PostgreSQL/RLS; no remote writes or map requests. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),crypto=require('node:crypto'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
let activeClient;
Module._load=function(n,...a){
 if(n==='@/lib/time/request-zone')return {requestZone:async()=> 'UTC'};
 if(n==='@/components/app/viewer-zone')return {useViewerZone:()=> 'UTC'};
 if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>activeClient};if(n==='@/lib/auth/session')return{get getAppShellIdentity(){return this.getAppShellAuth},getAppShellAuth:async()=>null};if(n==='@/components/app/app-shell')return{AppShell:({children})=>children};return load.call(this,n,...a)};
const expand=t=>typeof t?.type==='function'&&['EventAgendaSection','EventSpeakersSection','InfoRow'].includes(t.type.name)?t.type(t.props):t;
const nodes=t=>t!==expand(t)?nodes(expand(t)):t==null||typeof t!=='object'?[]:Array.isArray(t)?t.flatMap(nodes):[t,...nodes(t.props?.children)];
const text=t=>t!==expand(t)?text(expand(t)):t==null?'':typeof t==='string'||typeof t==='number'?String(t):Array.isArray(t)?t.map(text).join(' '):text(t.props?.children);
(async()=>{
 const r=await require('./test-support/events-db.cjs').createEventsDb(),{db,ids}=r;
 await require('./test-support/event-covers-db.cjs').addOrganisationEventSchema(r);

 const create=require(root+'/src/app/api/events/route.ts').POST,edit=require(root+'/src/app/api/training-provider/academy/route.ts').POST,patch=require(root+'/src/app/api/training-provider/academy/[courseEventId]/status/route.ts').PATCH;
 const {getPublishedAcademyItemById}=require(root+'/src/lib/academy/queries.ts'),{getTrainingProviderCourseEvents}=require(root+'/src/lib/academy/provider-management.ts');
 const {eventMapHref,eventAddressLine}=require(root+'/src/lib/events/location.ts'),page=require(root+'/src/app/(community)/events/[courseEventId]/page.tsx').default;
 const base={mode:'in_person',title:'E13 address review',description:'A real local event for venue and street address validation.',location:'Sample Welding Institute, Room 3A',status:'draft'};
 const make=(extra={},id=crypto.randomUUID(),headers={})=>{const f=new FormData();for(const[k,v]of Object.entries({...base,...extra}))f.set(k,v);return new Request('http://local/events',{method:'POST',body:f,headers:{'X-Weldoo-Event-Request':id,...headers}})};
 const change=(id,extra={})=>{const f=new FormData();for(const[k,v]of Object.entries({courseEventId:id,type:'sector_event',title:base.title,description:base.description,location:base.location,status:'draft',...extra}))f.set(k,v);return new Request('http://local/management',{method:'POST',body:f})};
 const status=(id,action)=>patch(new Request('http://local/status',{method:'PATCH',body:JSON.stringify({action}),headers:{'Content-Type':'application/json'}}),{params:Promise.resolve({courseEventId:id})});
 const sql=async(q,p=[])=>{await r.idle();await db.exec('reset role');return db.query(q,p)};
 const row=async id=>(await sql('select * from public.course_events where id=$1',[id])).rows[0];
 try{
  process.env.WELDOO_EVENT_LOCATION_V21_ENABLED='true';process.env.WELDOO_EVENTS_DISCOVERY_V21_ENABLED='true';
  for(const[actor,expected]of [[null,401],[ids.professional,403],[ids.company,200],[ids.inactive,403]]){activeClient=r.client(actor);assert.equal((await create(make())).status,expected)}
  activeClient=r.client(ids.training_provider);assert.equal((await create(make({},undefined,{'X-Weldoo-Viewer':ids.company}))).status,409);
  for(const address of ['X'.repeat(241),'Street\n12','Street'+String.fromCharCode(1)+'12']){const res=await create(make({eventAddress:address}));assert.equal(res.status,400);assert.ok((await res.json()).errors.eventAddress)}
  const repeated=await make().formData();repeated.append('eventAddress','A');repeated.append('eventAddress','B');assert.equal((await create(new Request('http://local/events',{method:'POST',body:repeated,headers:{'X-Weldoo-Event-Request':crypto.randomUUID()}}))).status,400);
  assert.equal((await create(make({mode:'virtual',eventAddress:'Physical address',onlineUrl:'https://example.test/meeting'}))).status,400);
  const address='Carrer de la Indústria 12, 2n A & B #3',id=crypto.randomUUID();let res=await create(make({eventAddress:'  '+address+'  ',eventCity:'Girona',eventCountry:'ES'},id));assert.equal(res.status,200);assert.equal((await row(id)).event_address,address);assert.equal((await row(id)).location,base.location);
  assert.equal((await create(make({eventAddress:'Replacement'},id))).status,200);assert.equal((await row(id)).event_address,address);
  for(const actor of [null,ids.professional,ids.company])assert.equal(await getPublishedAcademyItemById(r.client(actor),id,{eventAddress:true}),null);
  assert.equal((await getTrainingProviderCourseEvents(r.client(ids.training_provider),ids.providerEntity)).find(x=>x.id===id).event_address,address);
  assert.equal((await edit(change(id))).status,200);assert.equal((await row(id)).event_address,address);
  activeClient=r.client(ids.company);assert.equal((await edit(change(id,{eventAddress:'Foreign change'}))).status,404);
  await sql("insert into public.training_providers(id,owner_profile_id,name)values($1,$2,'Another centre')",['22000000-0000-4000-8000-000000000007',ids.other]);await sql("update public.profiles set profile_type='training_provider' where id=$1",[ids.other]);activeClient=r.client(ids.other);assert.equal((await edit(change(id,{eventAddress:'Foreign change'}))).status,404);assert.equal((await r.as(ids.other,'update public.course_events set event_address=$2 where id=$1 returning id',[id,'Foreign change'])).rows.length,0);activeClient=r.client(ids.training_provider);
  for(const value of ['', ' padded ', 'X'.repeat(241), 'Street\n12', '\t'])await assert.rejects(()=>r.as(ids.training_provider,'update public.course_events set event_address=$2 where id=$1',[id,value]));
  await assert.rejects(()=>r.as(ids.training_provider,"update public.course_events set type='online_course' where id=$1",[id]));await assert.rejects(()=>r.as(ids.training_provider,"update public.course_events set online_url='https://example.test/online' where id=$1",[id]));
  assert.equal((await edit(change(id,{type:'workshop',eventAddress:'Course address'}))).status,400);assert.equal((await edit(change(id,{eventAddress:address,onlineUrl:'https://example.test/online'}))).status,400);
  assert.equal((await status(id,'publish')).status,200);activeClient=r.client(null);
  let tree=await page({params:Promise.resolve({courseEventId:id})});assert.ok(text(tree).includes(address+', Girona, Spain'));let maps=nodes(tree).filter(x=>x.props?.href?.startsWith('https://www.google.com/maps/'));assert.equal(maps.length,1);let link=new URL(maps[0].props.href);assert.equal(link.origin,'https://www.google.com');assert.equal(link.searchParams.get('api'),'1');assert.equal(link.searchParams.get('query'),address+', Girona, Spain');assert.equal(link.searchParams.size,2);assert.equal(maps[0].props.target,'_blank');assert.match(maps[0].props.rel,/noreferrer/);
  assert.equal(eventMapHref({}),null);assert.equal(eventAddressLine({country:'ES'}),'Spain');const injection=new URL(eventMapHref({address:'https://evil.test/?api=0&query=other#fragment'}));assert.equal(injection.origin,'https://www.google.com');assert.equal(injection.searchParams.get('api'),'1');assert.equal(injection.hash,'');assert.equal(injection.searchParams.size,2);assert.equal(eventMapHref({address:'焊'.repeat(240)}),null);
  const log=[];await getPublishedAcademyItemById(r.client(null,{log}),id);assert.ok(log.every(q=>!q.select?.includes('event_address')));
  activeClient=r.client(ids.training_provider);assert.equal((await status(id,'archive')).status,200);assert.equal(await getPublishedAcademyItemById(r.client(null),id,{eventAddress:true}),null);
  assert.equal((await edit(change(id,{eventAddress:'',status:'published'}))).status,200);assert.equal((await row(id)).event_address,null);assert.equal((await row(id)).location,base.location);
  tree=await page({params:Promise.resolve({courseEventId:id})});assert.ok(text(tree).includes(base.location));assert.ok(!text(tree).includes(address));
  assert.equal((await edit(change(id,{eventAddress:'Street 25'}))).status,200);assert.equal((await edit(change(id,{location:'Online',onlineUrl:'https://example.test/online',status:'published'}))).status,200);assert.equal((await row(id)).event_address,null);assert.equal((await row(id)).event_city,null);assert.equal((await row(id)).event_country,null);
  tree=await page({params:Promise.resolve({courseEventId:id})});assert.equal(nodes(tree).filter(x=>x.props?.href?.startsWith('https://www.google.com/maps/')).length,0);assert.ok(!text(tree).includes('Street 25'));
  const malicious='<img src=x onerror=alert(1)>';assert.equal((await edit(change(id,{eventAddress:malicious,status:'published'}))).status,200);tree=await page({params:Promise.resolve({courseEventId:id})});assert.ok(text(tree).includes(malicious));assert.ok(!nodes(tree).some(x=>x.props?.dangerouslySetInnerHTML||x.type==='img'&&x.props.src==='x'));
  activeClient=r.client(ids.training_provider,{failTable:'course_events'});assert.equal((await edit(change(id,{eventAddress:'Keep on retry'}))).status,503);
  process.env.WELDOO_EVENT_LOCATION_V21_ENABLED='false';activeClient=r.client(ids.training_provider);assert.equal((await create(make({eventAddress:'Unavailable'}))).status,400);assert.equal((await edit(change(id,{eventAddress:'Unavailable'}))).status,400);assert.equal((await edit(change(id))).status,200);assert.equal((await row(id)).event_address,malicious);
  const readLog=[];await getTrainingProviderCourseEvents(r.client(ids.training_provider,{log:readLog}),ids.providerEntity);assert.ok(readLog.every(q=>!q.select?.includes('event_address')));
  const checks=await sql(fs.readFileSync(root+'/src/db/checks/0027_event_address_preflight.sql','utf8'));assert.ok(checks.rows.every(x=>x.passed),JSON.stringify(checks.rows));
  console.log('PASS E13 address validation/limits, roles/session, private drafts, published address, safe encoded Maps URL, escaping, owner editing/clearing, preserved venue/legacy clients, virtual conversion, archive, SQL/RLS constraints, flags and preflight; no remote writes or Maps requests');
 }finally{delete process.env.WELDOO_EVENT_LOCATION_V21_ENABLED;delete process.env.WELDOO_EVENTS_DISCOVERY_V21_ENABLED;await r.idle();await db.close()}
 const old=await require('./test-support/profile-tabs-db.cjs').createReviewDb();try{await old.db.exec(fs.readFileSync(root+'/src/db/migrations/0023_academy_management_access.sql','utf8'));await old.db.exec(fs.readFileSync(root+'/src/db/migrations/0027_event_address.sql','utf8'));process.env.WELDOO_EVENT_LOCATION_V21_ENABLED='true';activeClient=old.client(old.ids.training_provider);const f=new FormData();for(const[k,v]of Object.entries({...base,status:'published',startDate:'2026-11-24',eventAddress:'Base schema street 7'}))f.set(k,v);const res=await create(new Request('http://local/events',{method:'POST',body:f,headers:{'X-Weldoo-Event-Request':crypto.randomUUID()}}));assert.equal(res.status,200);const id=(await res.json()).courseEventId;assert.equal((await getPublishedAcademyItemById(old.client(null),id,{eventAddress:true})).event_address,'Base schema street 7');console.log('PASS E13 independent of optional 0022/0024/0025/0026 migrations');}finally{delete process.env.WELDOO_EVENT_LOCATION_V21_ENABLED;await old.idle();await old.db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
