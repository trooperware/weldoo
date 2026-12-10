/* eslint-disable @typescript-eslint/no-require-imports -- Actual handlers and page against disposable PostgreSQL/RLS; notifications stubbed. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let activeClient,shellAuth=null;const notifications=[];
Module._load=function(n,...a){
 if(n==='@/lib/time/request-zone')return {requestZone:async()=> 'UTC'};
 if(n==='@/components/app/viewer-zone')return {useViewerZone:()=> 'UTC'};
 if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>activeClient};if(n==='@/lib/auth/session')return{get getAppShellIdentity(){return this.getAppShellAuth},getAppShellAuth:async()=>shellAuth};if(n==='@/lib/notifications/events')return{publishNotificationEvent:async payload=>notifications.push(payload)};if(n==='@/components/app/app-shell')return{AppShell:({children})=>children};return load.call(this,n,...a)};
// Expand only the pure program sections extracted from the detail page.
const expand=t=>typeof t?.type==='function'&&['EventAgendaSection','EventSpeakersSection'].includes(t.type.name)?t.type(t.props):t;
const text=t=>t!==expand(t)?text(expand(t)):t==null?'':typeof t==='string'||typeof t==='number'?String(t):Array.isArray(t)?t.map(text).join(' '):text(t.props?.children);
const elements=t=>t!==expand(t)?elements(expand(t)):t==null||typeof t!=='object'?[]:Array.isArray(t)?t.flatMap(elements):[t,...elements(t.props?.children)];
(async()=>{
 const r=await require('./test-support/events-db.cjs').createEventsDb(),{db,ids}=r;
 const save=require(root+'/src/app/api/academy/[courseEventId]/save/route.ts'),interest=require(root+'/src/app/api/academy/[courseEventId]/interest/route.ts');
 const detail=require(root+'/src/lib/events/detail.ts'),page=require(root+'/src/app/(community)/events/[courseEventId]/page.tsx');
 const {getOwnProfileTabData}=require(root+'/src/lib/profile/own-tab-queries.ts');
 const call=(route,method,id=ids.event,body={},viewer)=>route[method](new Request('http://localhost/api/academy/'+id,{method,headers:{'Content-Type':'application/json',...(viewer?{'X-Weldoo-Viewer':viewer}:{})},...(method==='POST'&&route===interest?{body:typeof body==='string'?body:JSON.stringify(body)}:{})}),{params:Promise.resolve({courseEventId:id})});
 const admin=async(sql,values=[])=>{await r.idle();await db.exec('reset role');return db.query(sql,values)};
 try{
  await require('./test-support/event-covers-db.cjs').addOrganisationEventSchema(r);
  for(const role of ['professional','company','training_provider']){
   const actor=ids[role];activeClient=r.client(actor);
   for(const route of [save,interest]){assert.equal((await call(route,'DELETE')).status,200);assert.equal((await call(route,'DELETE')).status,200);const responses=await Promise.all([call(route,'POST',ids.event,{note:'  Interested in inspection.  '},actor),call(route,'POST',ids.event,{note:'Retry should not replace first note.'},actor)]);assert.deepEqual(responses.map(x=>x.status),[200,200]);}
   assert.deepEqual(await detail.readEventActionState(activeClient,ids.event,actor),{saved:true,interested:true});
   const own=await getOwnProfileTabData(activeClient,actor,role,{tab:'events',pages:{}});for(const key of ['saved','interested'])assert.ok(own.sections.find(s=>s.key===key).items.some(x=>x.href==='/events/'+ids.event));
   assert.equal((await call(save,'DELETE')).status,200);assert.equal((await call(interest,'DELETE')).status,200);assert.deepEqual(await detail.readEventActionState(activeClient,ids.event,actor),{saved:false,interested:false});
   const cleared=await getOwnProfileTabData(activeClient,actor,role,{tab:'events',pages:{}});for(const key of ['saved','interested'])assert.ok(!cleared.sections.find(s=>s.key===key).items.some(x=>x.href==='/events/'+ids.event));
   for(const route of [save,interest])assert.equal((await call(route,'POST',ids.event,{note:'Restored interest.'})).status,200);
   assert.equal((await r.as(actor,'select count(*)::int n from public.saved_items where profile_id=$1 and item_type=\'job\'',[actor])).rows[0].n,1);
   assert.equal((await r.as(actor,'select count(*)::int n from public.saved_items where profile_id=$1 and course_event_id=$2',[actor,ids.course])).rows[0].n,1);
   console.log('PASS '+role+': concurrent/idempotent save and interest, withdraw/re-add, persisted own profile sections, unrelated job/course saves preserved');
  }
  assert.equal(notifications.length,4);assert.ok(notifications.every(n=>n.recipientProfileId===ids.training_provider&&n.actorProfileId!==ids.training_provider));
  assert.equal((await admin('select count(*)::int n from public.saved_items where profile_id=$1 and course_event_id=$2',[ids.other,ids.event])).rows[0].n,1);
  assert.equal((await admin('select count(*)::int n from public.course_event_interests where profile_id=$1 and course_event_id=$2',[ids.other,ids.event])).rows[0].n,1);
  for(const [actor,status]of [[null,401],[ids.inactive,403]]){activeClient=r.client(actor);for(const route of [save,interest])for(const method of ['POST','DELETE'])assert.equal((await call(route,method)).status,status)}
  await admin('update public.profiles set onboarding_completed=false where id=$1',[ids.pending]);activeClient=r.client(ids.pending);for(const route of [save,interest])assert.equal((await call(route,'POST')).status,403);
  activeClient=r.client(ids.professional);for(const route of [save,interest]){assert.equal((await call(route,'POST','bad-id')).status,400);assert.equal((await call(route,'POST',ids.event,{},ids.company)).status,409);assert.equal((await call(route,'POST',ids.draftEvent)).status,404);assert.equal((await call(route,'POST','44000000-0000-4000-8000-999999999999')).status,404)}
  for(const body of ['{','null','[]',{note:'x'.repeat(1001)},{note:7},{note:'ok',profile_id:ids.company}])assert.equal((await call(interest,'POST',ids.event,body)).status,400);
  for(const status of ['draft','closed','archived']){await admin('update public.course_events set status=$2 where id=$1',[ids.event,status]);activeClient=r.client(ids.training_provider);assert.equal((await call(save,'POST')).status,404);assert.equal((await call(interest,'POST')).status,404)}
  activeClient=r.client(ids.professional);for(const route of [save,interest])assert.equal((await call(route,'DELETE')).status,200);
  await assert.rejects(()=>r.as(ids.professional,"insert into public.saved_items(profile_id,item_type,course_event_id)values($1,'course_event',$2)",[ids.professional,ids.event]));await assert.rejects(()=>r.as(ids.professional,'insert into public.course_event_interests(profile_id,course_event_id)values($1,$2)',[ids.company,ids.course]));
  assert.equal((await r.as(ids.professional,'delete from public.course_event_interests where profile_id=$1 returning id',[ids.company])).rows.length,0);
  await admin("update public.course_events set status='published' where id=$1",[ids.event]);
  for(const [route,table]of [[save,'saved_items'],[interest,'course_event_interests']]){
   const base=r.client(ids.professional);activeClient={...base,from(name){const q=base.from(name);if(name===table){const insert=q.insert;q.insert=(...args)=>{insert.apply(q,args);const then=q.then;q.then=(resolve,reject)=>r.as(ids.training_provider,"update public.course_events set status='draft' where id=$1",[ids.event]).then(()=>then.call(q,resolve,reject));return q;}}return q;}};
   assert.equal((await call(route,'POST')).status,409);await admin("update public.course_events set status='published' where id=$1",[ids.event]);
  }
  console.log('PASS guest/inactive/incomplete/session change, strict note validation, foreign ownership, unpublished targets, stale cleanup and actual RLS denial');
  for(const table of ['profiles','course_events','saved_items','course_event_interests']){activeClient=r.client(ids.professional,{failTable:table});const routes=table==='saved_items'?[save]:table==='course_event_interests'?[interest]:[save,interest];for(const route of routes)assert.equal((await call(route,'POST')).status,503)}
  activeClient=r.client(ids.company,{failTable:'saved_items'});assert.deepEqual(await detail.readEventActionState(activeClient,ids.event,ids.company),{saved:null,interested:true});activeClient=r.client(ids.company,{failTable:'course_event_interests'});assert.deepEqual(await detail.readEventActionState(activeClient,ids.event,ids.company),{saved:true,interested:null});
  for(const [value,expected]of [['javascript:alert(1)',null],['data:text/html,x',null],['https://user:pass@example.test',null],['/relative',null],[' https://example.test/register ','https://example.test/register']])assert.equal(detail.eventExternalUrl(value),expected);
  activeClient=r.client(ids.professional);shellAuth={profileId:ids.professional,profileType:'professional',status:'active',onboardingCompleted:true};
  await admin("update public.course_events set starts_at=now()-interval '2 days',ends_at=now()-interval '1 day',capacity=60,price_text='€45',agenda=E'10:00 Welcome\n11:00 Inspection forum',external_registration_url='https://example.test/register',event_country='ES',event_city='Girona',event_language='ca' where id=$1",[ids.event]);process.env.WELDOO_EVENTS_DISCOVERY_V21_ENABLED='true';
  let tree=await page.default({params:Promise.resolve({courseEventId:ids.event}),searchParams:Promise.resolve({returnTo:'/events?view=calendar&month=2026-11&country=ES'})}),content=text(tree);
  for(const expected of ['€45','10:00 Welcome','11:00 Inspection forum','No speakers listed yet.','Register now'])assert.ok(content.includes(expected),expected);
  const persisted=await detail.readEventDetail(ids.event);assert.equal(persisted.capacity,60);assert.equal(persisted.event_language,'ca');assert.ok(!elements(tree).some(x=>['Capacity','Country','City','Language'].includes(x.props?.label)));
  for(const fabricated of ['Registered','spots left','68%','Weldoo Speaker','Event highlights'])assert.ok(!content.includes(fabricated),fabricated);
  assert.ok(elements(tree).some(x=>x.props?.href?.includes('/events?')&&x.props.href.includes('month=2026-11')));assert.ok(!elements(tree).some(x=>x.props?.href==='https://example.test/register'));assert.equal(persisted.external_registration_url,'https://example.test/register');assert.ok(elements(tree).some(x=>x.type==='button'&&x.props.disabled&&text(x).includes('Register now')));assert.equal(persisted.provider.id,ids.providerEntity);assert.ok(!elements(tree).some(x=>x.props?.href==='/training-providers/'+ids.providerEntity));
  await assert.rejects(()=>page.default({params:Promise.resolve({courseEventId:ids.draftEvent})}),/NEXT_HTTP_ERROR_FALLBACK;404/);
  const academyPage=require(root+'/src/app/(community)/academy/[courseEventId]/page.tsx').default;await assert.rejects(()=>academyPage({params:Promise.resolve({courseEventId:ids.event})}),/NEXT_REDIRECT/);assert.ok(await academyPage({params:Promise.resolve({courseEventId:ids.course})}));
  assert.equal(await detail.readEventDetail(ids.course),null);assert.equal(await detail.readEventDetail(ids.draftEvent),null);assert.equal(await detail.readEventDetail('bad'),null);
  await admin("update public.course_events set price_text=null,agenda=null,external_registration_url='javascript:alert(1)' where id=$1",[ids.event]);tree=await page.default({params:Promise.resolve({courseEventId:ids.event})});content=text(tree);assert.ok(content.includes('Price TBC'));assert.ok(content.includes('No agenda listed yet.'));assert.ok(!content.includes('Register on organizer'));assert.ok(!elements(tree).some(x=>x.props?.href?.startsWith('javascript:')));
  await admin("update public.course_events set starts_at=now()+interval '1 day',ends_at=now()+interval '2 days' where id=$1",[ids.event]);
  activeClient=r.client(ids.professional,{failTable:'saved_items'});tree=await page.default({params:Promise.resolve({courseEventId:ids.event})});assert.ok(text(tree).includes('Could not load your saved status.'));assert.ok(text(tree).includes('Reload actions'));
  activeClient=r.client(ids.professional,{failTable:'course_events'});assert.ok(text(await page.default({params:Promise.resolve({courseEventId:ids.event})})).includes('Could not load this event'));assert.equal((await page.generateMetadata({params:Promise.resolve({courseEventId:ids.event})})).title,'Event | Weldoo');
  console.log('PASS real detail composition, UTC/context links, published sector events only, genuine price/agenda, preserved capacity/organizer data without extra detail controls, unknown action states and recoverable read failures');
 }finally{delete process.env.WELDOO_EVENTS_DISCOVERY_V21_ENABLED;await r.idle();await db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
