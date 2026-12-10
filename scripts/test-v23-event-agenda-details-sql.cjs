/* eslint-disable @typescript-eslint/no-require-imports -- Real program endpoints/queries and PostgreSQL/RLS in disposable local data. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),crypto=require('node:crypto'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
let activeClient;
Module._load=function(n,...a){
 if(n==='@/lib/time/request-zone')return {requestZone:async()=> 'UTC'};
 if(n==='@/components/app/viewer-zone')return {useViewerZone:()=> 'UTC'};
 if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>activeClient};if(n==='@/lib/auth/session')return{get getAppShellIdentity(){return this.getAppShellAuth},getAppShellAuth:async()=>null};if(n==='@/components/app/app-shell')return{AppShell:({children})=>children};return load.call(this,n,...a)};
const expand=t=>typeof t?.type==='function'&&['EventAgendaSection','EventSpeakersSection'].includes(t.type.name)?t.type(t.props):t;
const nodes=t=>t!==expand(t)?nodes(expand(t)):t==null||typeof t!=='object'?[]:Array.isArray(t)?t.flatMap(nodes):[t,...nodes(t.props?.children)];
const text=t=>t!==expand(t)?text(expand(t)):t==null?'':typeof t==='string'||typeof t==='number'?String(t):Array.isArray(t)?t.map(text).join(' '):text(t.props?.children);
(async()=>{
 const r=await require('./test-support/events-db.cjs').createEventsDb(),{db,ids}=r;
 await require('./test-support/event-covers-db.cjs').addOrganisationEventSchema(r);

 process.env.WELDOO_EVENT_AGENDA_V23_ENABLED='true';

 const create=require(root+'/src/app/api/events/route.ts').POST,edit=require(root+'/src/app/api/training-provider/academy/route.ts').POST,patch=require(root+'/src/app/api/training-provider/academy/[courseEventId]/status/route.ts').PATCH;
 const {getPublishedAcademyItemById}=require(root+'/src/lib/academy/queries.ts'),{getTrainingProviderCourseEvents}=require(root+'/src/lib/academy/provider-management.ts');
 const page=require(root+'/src/app/(community)/events/[courseEventId]/page.tsx').default;
 const base={mode:'in_person',title:'E12 program review',description:'A real local event for agenda and speaker validation.',status:'draft'};
 const make=(extra={},id=crypto.randomUUID(),headers={})=>{const f=new FormData();for(const[k,v]of Object.entries({...base,...extra}))f.set(k,v);return new Request('http://local/events',{method:'POST',body:f,headers:{'X-Weldoo-Event-Request':id,...headers}})};
 const change=(id,extra={})=>{const f=new FormData();for(const[k,v]of Object.entries({courseEventId:id,type:'sector_event',title:base.title,description:base.description,status:'draft',...extra}))f.set(k,v);return new Request('http://local/management',{method:'POST',body:f})};
 const status=(id,action)=>patch(new Request('http://local/status',{method:'PATCH',body:JSON.stringify({action}),headers:{'Content-Type':'application/json'}}),{params:Promise.resolve({courseEventId:id})});
 const sql=async(q,p=[])=>{await r.idle();await db.exec('reset role');return db.query(q,p)};
 const row=async id=>(await sql('select * from public.course_events where id=$1',[id])).rows[0];
 try{
  process.env.WELDOO_EVENT_PROGRAM_V21_ENABLED='true';
  for(const[actor,expected]of [[null,401],[ids.professional,403],[ids.company,200],[ids.inactive,403]]){activeClient=r.client(actor);assert.equal((await create(make())).status,expected)}
  activeClient=r.client(ids.training_provider);assert.equal((await create(make({},undefined,{'X-Weldoo-Viewer':ids.company}))).status,409);
  const badDays=['null','{}','[null]','[[{}]]','["text"]','[{"title":"","timeRange":""}]','[{"title":"Day"}]','[{"title":"Day","timeRange":7}]',JSON.stringify([{title:'D'.repeat(181),timeRange:''}]),JSON.stringify([{title:'D',timeRange:'T'.repeat(81)}]),JSON.stringify(Array.from({length:15},()=>({title:'D',timeRange:''}))),JSON.stringify([{title:'Day',timeRange:'',extra:'rejected'}])];
  for(const extra of [{startTime:'29:00'},{endTime:'12:99'},{description:'x'.repeat(2001)},{description:null},{startTime:3},{slots:[]},{slots:[{startTime:'29:20',endTime:'17:00'}]},{slots:[{startTime:'09:00'}]}]) badDays.push(JSON.stringify([{title:'Day',timeRange:'',...extra}]));
  const badSpeakers=['not JSON','null','[null]','[{"name":"   ","role":""}]','[{"name":"A"}]','[{"name":"A","role":null}]',JSON.stringify([{name:'N'.repeat(121),role:''}]),JSON.stringify([{name:'Name',role:'R'.repeat(181)}]),JSON.stringify(Array.from({length:25},()=>({name:'N',role:''}))),JSON.stringify([{name:'Name',role:'',profileId:ids.other}])];
  for(const[field,list]of [['agendaDays',badDays],['speakers',badSpeakers]])for(const value of list){const res=await create(make({[field]:value}));assert.equal(res.status,400,field+value);assert.ok((await res.json()).errors[field])}
  const repeated=await make().formData();repeated.append('speakers','[]');repeated.append('speakers','[]');assert.equal((await create(new Request('http://local/events',{method:'POST',body:repeated,headers:{'X-Weldoo-Event-Request':crypto.randomUUID()}}))).status,400);
  let res=await create(make({agendaDays:'[{"title":"Day 1","timeRange":""},{"title":"","timeRange":""}]'}));assert.match((await res.json()).errors.agendaDays,/^Day 2:/);
  const days=[{title:'  Day 1 – Keynotes  ',timeRange:' 09:00 – 18:00 UTC '},{title:'Day 2 – Practice, inspection and discussion',timeRange:'10:15 – 12:30',startTime:'10:15',endTime:'12:30',description:'<b>Practical welding</b>'}],speakers=[{name:'  Anna Martí  ',role:' Instructor · Sample Centre '},{name:'焊接 👩‍🏭',role:''},{name:'<img src=x onerror=alert(1)>',role:'<b>Engineer</b>'}];
  const normalDays=days.map(x=>({...x,title:x.title.trim(),timeRange:x.timeRange.trim()})),normalSpeakers=speakers.map(x=>({name:x.name.trim(),role:x.role.trim()}));
  const id=crypto.randomUUID();res=await create(make({agendaDays:JSON.stringify(days),speakers:JSON.stringify(speakers),agenda:'Existing agenda note'},id));assert.equal(res.status,200);assert.deepEqual((await row(id)).agenda_days,normalDays);assert.deepEqual((await row(id)).speakers,normalSpeakers);
  res=await create(make({agendaDays:'[]',speakers:'[]'},id));assert.equal(res.status,200);assert.deepEqual((await row(id)).agenda_days,normalDays);
  for(const actor of [null,ids.professional,ids.company])assert.equal(await getPublishedAcademyItemById(r.client(actor),id,{eventProgram:true}),null);
  const own=await getTrainingProviderCourseEvents(r.client(ids.training_provider),ids.providerEntity);assert.deepEqual(own.find(x=>x.id===id).speakers,normalSpeakers);
  assert.equal((await edit(change(id))).status,200);assert.equal((await row(id)).agenda,'Existing agenda note');assert.deepEqual((await row(id)).speakers,normalSpeakers);
  activeClient=r.client(ids.company);assert.equal((await edit(change(id,{speakers:'[]'}))).status,404);
  await sql("insert into public.training_providers(id,owner_profile_id,name)values($1,$2,'Another centre')",['22000000-0000-4000-8000-000000000007',ids.other]);await sql("update public.profiles set profile_type='training_provider' where id=$1",[ids.other]);activeClient=r.client(ids.other);assert.equal((await edit(change(id,{speakers:'[]'}))).status,404);assert.equal((await r.as(ids.other,"update public.course_events set speakers='[]' where id=$1 returning id",[id])).rows.length,0);activeClient=r.client(ids.training_provider);
  for(const value of badDays)await assert.rejects(()=>r.as(ids.training_provider,'update public.course_events set agenda_days=$2::jsonb where id=$1',[id,value]));
  for(const value of badSpeakers)await assert.rejects(()=>r.as(ids.training_provider,'update public.course_events set speakers=$2::jsonb where id=$1',[id,value]));
  await assert.rejects(()=>r.as(ids.training_provider,"update public.course_events set type='online_course' where id=$1",[id]));assert.equal((await edit(change(id,{type:'online_course',agendaDays:JSON.stringify(normalDays)}))).status,400);
  process.env.WELDOO_EVENT_AGENDA_V23_ENABLED='false';assert.equal((await create(make({agendaDays:JSON.stringify(normalDays)}))).status,400);assert.equal((await edit(change(id,{agendaDays:JSON.stringify(normalDays)}))).status,400);assert.equal((await edit(change(id))).status,200);assert.deepEqual((await row(id)).agenda_days,normalDays);process.env.WELDOO_EVENT_AGENDA_V23_ENABLED='true';
  const editedDays=[{...normalDays[1],slots:[{startTime:'10:15',endTime:'12:30',description:'<b>Practical welding</b>'},{startTime:'13:00',endTime:'14:30',description:'Workshop'}]},{title:'Day 3 – Review',timeRange:'Morning'}];assert.equal((await edit(change(id,{agendaDays:JSON.stringify(editedDays)}))).status,200);assert.deepEqual((await row(id)).speakers,normalSpeakers);
  assert.equal((await status(id,'publish')).status,200);const detail=await getPublishedAcademyItemById(r.client(null),id,{eventProgram:true});assert.deepEqual(detail.agenda_days,editedDays);assert.deepEqual(detail.speakers,normalSpeakers);
  activeClient=r.client(null);let tree=await page({params:Promise.resolve({courseEventId:id})});let content=text(tree);for(const value of ['Day 3 – Review','Morning','13:00 – 14:30','Workshop','10:15 – 12:30','<b>Practical welding</b>','Anna Martí','Instructor · Sample Centre','Agenda notes','Existing agenda note',speakers[2].name])assert.ok(content.includes(value),value);assert.ok(!nodes(tree).some(x=>x.props?.dangerouslySetInnerHTML));assert.ok(!nodes(tree).some(x=>x.type==='img'&&x.props.src==='x'));
  const log=[];await getPublishedAcademyItemById(r.client(null,{log}),id);assert.ok(log.every(q=>!q.select?.includes('agenda_days')));
  activeClient=r.client(ids.training_provider);assert.equal((await status(id,'archive')).status,200);assert.equal(await getPublishedAcademyItemById(r.client(null),id,{eventProgram:true}),null);
  assert.equal((await edit(change(id,{agendaDays:'[]',speakers:'[]',status:'published'}))).status,200);assert.equal((await row(id)).agenda,'Existing agenda note');assert.deepEqual((await row(id)).agenda_days,[]);assert.deepEqual((await row(id)).speakers,[]);
  tree=await page({params:Promise.resolve({courseEventId:id})});content=text(tree);assert.ok(content.includes('Existing agenda note'));assert.ok(content.includes('No speakers listed yet.'));
  assert.equal((await edit(change(id,{agenda:'',agendaDays:JSON.stringify([{title:'Day',timeRange:''}]),speakers:JSON.stringify([{name:'N',role:''}])}))).status,200);assert.equal((await row(id)).agenda,null);
  activeClient=r.client(ids.training_provider,{failTable:'course_events'});assert.equal((await edit(change(id))).status,503);
  process.env.WELDOO_EVENT_PROGRAM_V21_ENABLED='false';activeClient=r.client(ids.training_provider);assert.equal((await create(make({agendaDays:JSON.stringify(normalDays)}))).status,400);assert.equal((await edit(change(id,{speakers:JSON.stringify(normalSpeakers)}))).status,400);assert.equal((await edit(change(id))).status,200);assert.deepEqual((await row(id)).speakers,[{name:'N',role:''}]);
  const readLog=[];await getTrainingProviderCourseEvents(r.client(ids.training_provider,{log:readLog}),ids.providerEntity);assert.ok(readLog.every(q=>!q.select?.includes('agenda_days')));
  const checks=await sql(fs.readFileSync(root+'/src/db/checks/0044_event_agenda_details_preflight.sql','utf8'));assert.ok(checks.rows.every(x=>x.passed),JSON.stringify(checks.rows));
  console.log('PASS E15 strict structured program/limits, roles/session, private drafts, owner editing, preserved legacy/omitted fields, idempotency, ordered publication, escaping, archive, clearing, SQL constraints and flags/preflight; no remote writes');
 }finally{delete process.env.WELDOO_EVENT_PROGRAM_V21_ENABLED;delete process.env.WELDOO_EVENT_AGENDA_V23_ENABLED;await r.idle();await db.close()}
 const old=await require('./test-support/profile-tabs-db.cjs').createReviewDb();try{await old.db.exec(fs.readFileSync(root+'/src/db/migrations/0023_academy_management_access.sql','utf8'));await old.db.exec(fs.readFileSync(root+'/src/db/migrations/0026_event_agenda_speakers.sql','utf8'));process.env.WELDOO_EVENT_PROGRAM_V21_ENABLED='true';activeClient=old.client(old.ids.training_provider);const f=new FormData();for(const[k,v]of Object.entries({...base,status:'published',startDate:'2026-11-24',speakers:'[{"name":"Base schema speaker","role":""}]'}))f.set(k,v);const res=await create(new Request('http://local/events',{method:'POST',body:f,headers:{'X-Weldoo-Event-Request':crypto.randomUUID()}}));assert.equal(res.status,200);const id=(await res.json()).courseEventId;assert.deepEqual((await getPublishedAcademyItemById(old.client(null),id,{eventProgram:true})).speakers,[{name:'Base schema speaker',role:''}]);console.log('PASS E12 independent of optional 0022/0024/0025 migrations');}finally{delete process.env.WELDOO_EVENT_PROGRAM_V21_ENABLED;await old.idle();await old.db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
