/* eslint-disable @typescript-eslint/no-require-imports -- Actual detail/API with temporary PostgreSQL/RLS; external notifications stubbed. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let activeClient,shellAuth=null;Module._load=function(n,...a){
 if(n==='@/lib/time/request-zone')return {requestZone:async()=> 'UTC'};
 if(n==='@/components/app/viewer-zone')return {useViewerZone:()=> 'UTC'};
 if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>activeClient};if(n==='@/lib/auth/session')return{get getAppShellIdentity(){return this.getAppShellAuth},getAppShellAuth:async()=>shellAuth};if(n==='@/lib/notifications/events')return{publishNotificationEvent:async()=>{}};if(n==='@/components/app/app-shell')return{AppShell:({children})=>children};return load.call(this,n,...a)};
const text=t=>t==null?'':typeof t==='string'||typeof t==='number'?String(t):Array.isArray(t)?t.map(text).join(' '):text(t.props?.children);
const elements=t=>t==null||typeof t!=='object'?[]:Array.isArray(t)?t.flatMap(elements):[t,...elements(t.props?.children)];
(async()=>{const r=await require('./test-support/events-db.cjs').createEventsDb(),{db,ids}=r;try{
 await db.exec(fs.readFileSync('src/db/migrations/0034_academy_discovery.sql','utf8'));process.env.WELDOO_ACADEMY_DISCOVERY_V21_ENABLED='true';
 const admin=async(q,args=[])=>{await r.idle();await db.exec('reset role');return db.query(q,args)};
 const save=require(root+'/src/app/api/academy/[courseEventId]/save/route.ts'),interest=require(root+'/src/app/api/academy/[courseEventId]/interest/route.ts');
 const detail=require(root+'/src/lib/academy/detail.ts'),nav=require(root+'/src/lib/academy/navigation.ts'),page=require(root+'/src/app/(community)/academy/[courseEventId]/page.tsx');
 const call=(route,method,id=ids.course,body={note:'Interested in this course.'},viewer)=>route[method](new Request('http://local/api/academy/'+id,{method,headers:{'Content-Type':'application/json',...(viewer?{'X-Weldoo-Viewer':viewer}:{})},...(method==='POST'&&route===interest?{body:JSON.stringify(body)}:{})}),{params:Promise.resolve({courseEventId:id})});
 const props=(id=ids.course,returnTo)=>({params:Promise.resolve({courseEventId:id}),searchParams:Promise.resolve({returnTo})});
 for(const role of ['professional','company','training_provider']){
  const actor=ids[role];activeClient=r.client(actor);
  for(const route of [save,interest]){assert.equal((await call(route,'DELETE')).status,200);const results=await Promise.all([call(route,'POST',ids.course,undefined,actor),call(route,'POST',ids.course,undefined,actor)]);assert.deepEqual(results.map(x=>x.status),[200,200]);}
  assert.deepEqual(await detail.readAcademyActionState(activeClient,ids.course,actor),{saved:true,interested:true});
  for(const route of [save,interest])assert.equal((await call(route,'DELETE')).status,200);
  assert.deepEqual(await detail.readAcademyActionState(activeClient,ids.course,actor),{saved:false,interested:false});
  for(const route of [save,interest])assert.equal((await call(route,'POST')).status,200);
 }
 for(const [actor,status]of [[null,401],[ids.inactive,403]]){activeClient=r.client(actor);for(const route of [save,interest])for(const method of ['POST','DELETE'])assert.equal((await call(route,method)).status,status)}
 activeClient=r.client(ids.professional);for(const route of [save,interest]){assert.equal((await call(route,'POST',ids.course,undefined,ids.company)).status,409);assert.equal((await call(route,'POST',ids.draftCourse)).status,404)}
 assert.equal((await call(interest,'POST',ids.course,{note:'x'.repeat(1001)})).status,400);
 assert.equal((await r.as(ids.professional,'delete from public.course_event_interests where profile_id=$1 returning id',[ids.company])).rows.length,0);
 await admin("update public.course_events set type='in_person_course',title='Real Academy detail',price_text='€125',capacity=24,agenda=E'10:00 Safety\n11:00 TIG practice',course_roles=array['welder'],course_language='es',location='Girona',starts_at='2026-11-15T23:30:00Z',ends_at='2026-11-16T01:00:00Z',external_registration_url='https://example.test/register',online_url=null,recording_url='https://example.test/recording' where id=$1",[ids.course]);
 const returnTo='/academy?type=in_person_course&level=basic&role=welder&language=es&from=2026-11-15&to=2026-11-16&q=TIG&page=2&provider=Local';
 const expected=nav.academyReturnHref(returnTo);assert.ok(expected.includes('page=2'));assert.ok(expected.includes('language=es'));
 for(const raw of ['https://evil.test','//evil.test','/academy#x','/academy?returnTo=https://evil.test','/academy?q=a&q=b','/academy?from=2026-02-30','/academy?page=0','/academy\\evil',['/academy']])assert.equal(nav.academyReturnHref(raw),'/academy',String(raw));
 assert.equal(new URL(nav.academyDetailHref(ids.course,expected),'http://local').searchParams.get('returnTo'),expected);
 activeClient=r.client(ids.professional);shellAuth={profileId:ids.professional,profileType:'professional',status:'active',onboardingCompleted:true};
 let tree=await page.default(props(ids.course,returnTo)),content=text(tree),els=elements(tree);
 for(const value of ['€125','10:00 Safety','11:00 TIG practice','does not confirm registration','UTC','Girona'])assert.ok(content.includes(value),value);
 assert.ok(els.some(e=>e.props?.label==='Capacity'&&e.props.children===24));assert.ok(els.some(e=>e.props?.label==='Language'&&e.props.children==='Spanish'));
 assert.ok(els.some(e=>e.props?.href===expected));assert.ok(els.some(e=>e.props?.href==='https://example.test/register'&&e.props.rel==='noopener noreferrer'));
 assert.ok(els.some(e=>e.props?.href==='/training-providers/'+ids.providerEntity));assert.ok(!content.includes('Manage this course'));
 assert.ok(els.some(e=>e.type?.name==='CourseInterestButton'&&e.props.allowCancel&&e.props.viewerId===ids.professional));assert.ok(els.some(e=>e.type?.name==='ShareLinkButton'&&e.props.path==='/academy/'+ids.course));
 for(const fabricated of ['registered','spots left','lessons completed','Mark as complete','Next lesson','Certificate','Instructors'])assert.ok(!content.includes(fabricated),fabricated);
 shellAuth={profileId:ids.training_provider,profileType:'training_provider',status:'active',onboardingCompleted:true,publicProfileHref:'/training-providers/'+ids.providerEntity};activeClient=r.client(ids.training_provider);assert.ok(text(await page.default(props())).includes('Manage this course'));
 shellAuth=null;activeClient=r.client(null);tree=await page.default(props(ids.course,returnTo));assert.ok(text(tree).includes('Sign in to save'));assert.ok(elements(tree).some(e=>e.props?.href?.startsWith('/auth/sign-in?redirectTo=')&&decodeURIComponent(e.props.href).includes('returnTo=')));
 shellAuth={profileId:ids.professional,profileType:'professional',status:'active',onboardingCompleted:true};
 for(const [table,key,message]of [['saved_items','saved','Could not load your saved status.'],['course_event_interests','interested','Could not load your interest.']]){activeClient=r.client(ids.professional,{failTable:table});assert.equal((await detail.readAcademyActionState(activeClient,ids.course,ids.professional))[key],null);tree=await page.default(props());assert.ok(text(tree).includes(message));assert.ok(text(tree).includes('Reload actions'));}
 activeClient=r.client(ids.professional,{failTable:'course_events'});assert.ok(text(await page.default(props(ids.course,returnTo))).includes('Could not load this course'));assert.equal((await page.generateMetadata(props())).title,'Course | Weldoo Academy');
 activeClient=r.client(ids.professional);assert.equal(await detail.readAcademyDetail('not-a-uuid'),null);await assert.rejects(page.default(props('invalid')),/404/);await assert.rejects(page.default(props(ids.draftCourse)),/404/);await assert.rejects(page.default(props(ids.event)),/NEXT_REDIRECT/);
 for(const type of ['online_course','webinar','workshop']){await admin('update public.course_events set type=$2,price_text=null,agenda=null,external_registration_url=$3,online_url=$4,recording_url=$5 where id=$1',[ids.course,type,'javascript:alert(1)','https://u:p@example.test','data:text/html,x']);tree=await page.default(props());content=text(tree);assert.ok(content.includes('Price TBC'));assert.ok(content.includes('No course content listed yet.'));assert.ok(!elements(tree).some(e=>/^(javascript:|data:|https:\/\/u:p)/.test(e.props?.href??'')));assert.ok(!content.includes('Mark as complete'));}
 const previous=process.env.TZ;for(const tz of ['UTC','America/Los_Angeles','Pacific/Kiritimati']){process.env.TZ=tz;assert.equal(detail.courseSchedule('2026-11-15T23:30:00Z','2026-11-16T01:00:00Z').date,'15 Nov 2026 – 16 Nov 2026 (UTC)');}if(previous===undefined)delete process.env.TZ;else process.env.TZ=previous;
 assert.equal(detail.courseSchedule('2026-11-15T10:00:00Z','2026-11-16T00:00:00Z').date,'15 Nov 2026 (UTC)');assert.equal(detail.courseSchedule(null,null).date,'Date TBC');assert.equal(detail.courseSchedule('2020-01-01','2020-01-02').status,'Session ended');assert.equal(detail.courseSchedule('2020-01-01',null).status,null);
 await admin("update public.course_events set status='draft' where id=$1",[ids.course]);activeClient=r.client(ids.professional);for(const route of [save,interest]){assert.equal((await call(route,'POST')).status,404);assert.equal((await call(route,'DELETE')).status,200);}
 process.env.WELDOO_ACADEMY_DISCOVERY_V21_ENABLED='false';console.log('PASS A03 course actions all member roles, concurrency/persistence/withdrawal, RLS/session/unpublished protections, real detail all course types, safe links/return URLs, UTC, no fabricated learning/registration, independent action errors and recoverable read failure');
}finally{await r.idle();await db.close()}})().catch(e=>{console.error(e);process.exitCode=1});
