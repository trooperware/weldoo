/* eslint-disable @typescript-eslint/no-require-imports -- Real event endpoints, queries and PostgreSQL/RLS; disposable local data only. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),crypto=require('node:crypto'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
let activeClient,auth;
Module._load=function(n,...a){
 if(n==='@/lib/time/request-zone')return {requestZone:async()=> 'UTC'};
 if(n==='@/components/app/viewer-zone')return {useViewerZone:()=> 'UTC'};
 if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>activeClient};if(n==='@/lib/auth/session')return{get getAppShellIdentity(){return this.getAppShellAuth},getAppShellAuth:async()=>auth};if(n==='@/components/app/app-shell')return{AppShell:({children})=>children};return load.call(this,n,...a)};
const nodes=t=>t==null||typeof t!=='object'?[]:Array.isArray(t)?t.flatMap(nodes):[t,...nodes(t.props?.children)];
const text=t=>t==null?'':typeof t==='string'||typeof t==='number'?String(t):Array.isArray(t)?t.map(text).join(' '):text(t.props?.children);
(async()=>{
 const r=await require('./test-support/events-db.cjs').createEventsDb(),{db,ids}=r;
 await require('./test-support/event-covers-db.cjs').addOrganisationEventSchema(r);

 const create=require(root+'/src/app/api/events/route.ts').POST,edit=require(root+'/src/app/api/training-provider/academy/route.ts').POST,patch=require(root+'/src/app/api/training-provider/academy/[courseEventId]/status/route.ts').PATCH;
 const {getPublishedAcademyItemById}=require(root+'/src/lib/academy/queries.ts'),{getTrainingProviderCourseEvents}=require(root+'/src/lib/academy/provider-management.ts');
 const base={mode:'in_person',title:'E11 expectation review',description:'A real local event for audience and expectation validation.',status:'draft'};
 const make=(extra={},id=crypto.randomUUID(),headers={})=>{const f=new FormData();for(const[k,v]of Object.entries({...base,...extra}))f.set(k,v);return new Request('http://local/events',{method:'POST',body:f,headers:{'X-Weldoo-Event-Request':id,...headers}})};
 const change=(id,extra={})=>{const f=new FormData();for(const[k,v]of Object.entries({courseEventId:id,type:'sector_event',title:base.title,description:base.description,status:'draft',...extra}))f.set(k,v);return new Request('http://local/management',{method:'POST',body:f})};
 const status=(id,action)=>patch(new Request('http://local/status',{method:'PATCH',body:JSON.stringify({action}),headers:{'Content-Type':'application/json'}}),{params:Promise.resolve({courseEventId:id})});
 const sql=async(q,p=[])=>{await r.idle();await db.exec('reset role');return db.query(q,p)};
 const row=async id=>(await sql('select * from public.course_events where id=$1',[id])).rows[0];
 try{
  process.env.WELDOO_EVENT_CONTENT_V21_ENABLED='true';
  for(const[actor,expected]of [[null,401],[ids.professional,403],[ids.company,200],[ids.inactive,403]]){activeClient=r.client(actor);assert.equal((await create(make())).status,expected)}
  activeClient=r.client(ids.training_provider);assert.equal((await create(make({},undefined,{'X-Weldoo-Viewer':ids.company}))).status,409);
  for(const[extra,key]of [[{audienceRoles:'["unknown"]'},'audienceRoles'],[{audienceRoles:'["welder","welder"]'},'audienceRoles'],[{audienceRoles:'null'},'audienceRoles'],[{audienceRoles:'{}'},'audienceRoles'],[{expectations:'not JSON'},'expectations'],[{expectations:'[null]'},'expectations'],[{expectations:'["   "]'},'expectations'],[{expectations:JSON.stringify(['a'.repeat(301)])},'expectations'],[{expectations:JSON.stringify(Array.from({length:13},(_,i)=>'Point '+i))},'expectations'],[{expectations:'["one"," one "]'},'expectations']]){const res=await create(make(extra));assert.equal(res.status,400,JSON.stringify(extra));assert.ok((await res.json()).errors[key])}
  const repeated=await make().formData();repeated.append('audienceRoles','[]');repeated.append('audienceRoles','[]');assert.equal((await create(new Request('http://local/events',{method:'POST',body:repeated,headers:{'X-Weldoo-Event-Request':crypto.randomUUID()}}))).status,400);
  const roles=['welding_engineer','welder'],points=['  Hands-on inspection, discussion and practice  ','<img src=x onerror=alert(1)>','Unicode: soldadura · 焊接'];
  const id=crypto.randomUUID();let res=await create(make({audienceRoles:JSON.stringify(roles),expectations:JSON.stringify(points)},id));assert.equal(res.status,200);assert.equal((await res.json()).courseEventId,id);
  assert.deepEqual((await row(id)).audience_roles,roles);assert.deepEqual((await row(id)).expectations,points.map(x=>x.trim()));
  res=await create(make({audienceRoles:'[]',expectations:'[]'},id));assert.equal(res.status,200);assert.deepEqual((await row(id)).audience_roles,roles);
  for(const actor of [null,ids.professional,ids.company])assert.equal((await getPublishedAcademyItemById(r.client(actor),id,{eventContent:true})),null);
  const own=await getTrainingProviderCourseEvents(r.client(ids.training_provider),ids.providerEntity);assert.deepEqual(own.find(x=>x.id===id).audience_roles,roles);
  assert.equal((await edit(change(id))).status,200);assert.deepEqual((await row(id)).expectations,points.map(x=>x.trim()));
  activeClient=r.client(ids.company);assert.equal((await edit(change(id,{expectations:'[]'}))).status,404);
  await sql("insert into public.training_providers(id,owner_profile_id,name)values($1,$2,'Another centre')",['22000000-0000-4000-8000-000000000007',ids.other]);await sql("update public.profiles set profile_type='training_provider' where id=$1",[ids.other]);
  activeClient=r.client(ids.other);assert.equal((await edit(change(id,{expectations:'[]'}))).status,404);assert.equal((await r.as(ids.other,'update public.course_events set expectations=$2 where id=$1 returning id',[id,['foreign']])).rows.length,0);
  activeClient=r.client(ids.training_provider);
  for(const[fragment,args]of [["audience_roles=array['invented']",[]],["audience_roles=array['welder','welder']",[]],["audience_roles=array[null]::text[]",[]],["expectations=array['']",[]],["expectations=array[' padded ']",[]],["expectations=array[null]::text[]",[]],["expectations=$2",[['x'.repeat(301)]]],["expectations=$2",[Array.from({length:13},(_,i)=>'P'+i)]],["expectations=array['same','same']",[]],["type='online_course'",[]]])await assert.rejects(()=>r.as(ids.training_provider,`update public.course_events set ${fragment} where id=$1`,[id,...args]));
  assert.equal((await edit(change(id,{type:'online_course',audienceRoles:'["welder"]'}))).status,400);
  assert.equal((await status(id,'publish')).status,200);
  const detail=await getPublishedAcademyItemById(r.client(null),id,{eventContent:true});assert.deepEqual(detail.expectations,points.map(x=>x.trim()));
  activeClient=r.client(null);auth=null;
  const tree=await require(root+'/src/app/(community)/events/[courseEventId]/page.tsx').default({params:Promise.resolve({courseEventId:id})});
  assert.ok(text(tree).includes('What to expect'));assert.ok(!text(tree).includes('Who is this event for?'));assert.deepEqual((await row(id)).audience_roles,roles);assert.ok(text(tree).includes(points[1]));assert.equal(nodes(tree).filter(n=>n.props?.dangerouslySetInnerHTML).length,0);
  assert.equal(nodes(tree).filter(n=>n.type==='img'&&n.props.src==='x').length,0);
  const genericLog=[];await getPublishedAcademyItemById(r.client(null,{log:genericLog}),id);assert.ok(genericLog.every(q=>!q.select?.includes('expectations')));
  activeClient=r.client(ids.training_provider);assert.equal((await status(id,'archive')).status,200);assert.equal(await getPublishedAcademyItemById(r.client(null),id,{eventContent:true}),null);
  assert.equal((await edit(change(id,{audienceRoles:'[]',expectations:'[]',status:'published'}))).status,200);assert.deepEqual((await row(id)).audience_roles,[]);assert.deepEqual((await row(id)).expectations,[]);
  const emptyTree=await require(root+'/src/app/(community)/events/[courseEventId]/page.tsx').default({params:Promise.resolve({courseEventId:id})});assert.ok(!text(emptyTree).includes('All roles'));assert.deepEqual((await row(id)).audience_roles,[]);assert.ok(!text(emptyTree).includes('What to expect'));
  assert.equal((await edit(change(id,{expectations:'["Only expectations changed"]'}))).status,200);assert.deepEqual((await row(id)).audience_roles,[]);
  activeClient=r.client(ids.training_provider,{failTable:'course_events'});assert.equal((await create(make({expectations:'["Preserve this on retry"]'}))).status,503);
  process.env.WELDOO_EVENT_CONTENT_V21_ENABLED='false';activeClient=r.client(ids.training_provider);assert.equal((await create(make({audienceRoles:'["welder"]'}))).status,400);assert.equal((await edit(change(id,{expectations:'["Unavailable"]'}))).status,400);assert.equal((await edit(change(id))).status,200);assert.deepEqual((await row(id)).expectations,['Only expectations changed']);
  const log=[];await getTrainingProviderCourseEvents(r.client(ids.training_provider,{log}),ids.providerEntity);assert.ok(log.every(q=>!q.select?.includes('audience_roles')));
  const checks=await sql(fs.readFileSync(root+'/src/db/checks/0025_event_content_preflight.sql','utf8'));assert.ok(checks.rows.every(x=>x.passed),JSON.stringify(checks.rows));
  console.log('PASS E11 role/session authorization, strict JSON lists/limits, private drafts, published content, escaping, editing/clearing, unchanged legacy clients, flags, RLS/SQL constraints and preflight; no remote writes');
 }finally{delete process.env.WELDOO_EVENT_CONTENT_V21_ENABLED;await r.idle();await db.close()}
 const legacy=await require('./test-support/profile-tabs-db.cjs').createReviewDb();try{
  await legacy.db.exec(fs.readFileSync(root+'/src/db/migrations/0023_academy_management_access.sql','utf8'));await legacy.db.exec(fs.readFileSync(root+'/src/db/migrations/0025_event_audience_expectations.sql','utf8'));activeClient=legacy.client(legacy.ids.training_provider);process.env.WELDOO_EVENT_CONTENT_V21_ENABLED='true';
  const f=new FormData();for(const[k,v]of Object.entries({...base,status:'published',startDate:'2026-11-24',expectations:'["Works without discovery or covers"]'}))f.set(k,v);const res=await create(new Request('http://local/events',{method:'POST',body:f,headers:{'X-Weldoo-Event-Request':crypto.randomUUID()}}));assert.equal(res.status,200);const id=(await res.json()).courseEventId;assert.deepEqual((await getPublishedAcademyItemById(legacy.client(null),id,{eventContent:true})).expectations,['Works without discovery or covers']);console.log('PASS E11 with 0025 and no optional 0022/0024 migrations');
 }finally{delete process.env.WELDOO_EVENT_CONTENT_V21_ENABLED;await legacy.idle();await legacy.db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
