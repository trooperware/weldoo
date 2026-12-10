/* eslint-disable @typescript-eslint/no-require-imports -- Real owner queries, rendered navigation and API actions against temporary PostgreSQL/RLS. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let client,auth;Module._load=function(n,...a){
 if(n==='@/lib/time/request-zone')return {requestZone:async()=> 'UTC'};
 if(n==='@/components/app/viewer-zone')return {useViewerZone:()=> 'UTC'};
 if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>client};if(n==='@/lib/auth/session')return{get getAppShellIdentity(){return this.getAppShellAuth},getAppShellAuth:async()=>auth};if(n==='@/lib/notifications/events')return{publishNotificationEvent:async()=>{}};if(n==='@/components/app/app-shell')return{AppShell:({children})=>children};return load.call(this,n,...a)};
const els=t=>t==null||typeof t!=='object'?[]:Array.isArray(t)?t.flatMap(els):[t,...els(t.props?.children)];
(async()=>{const r=await require('./test-support/events-db.cjs').createEventsDb(),{ids,db}=r;try{
 const {getOwnProfileTabData:own}=require('../src/lib/profile/own-tab-queries.ts'),{OwnProfileTabView:view}=require('../src/components/profile/own-profile-tab-content.tsx');
 const nav=require('../src/lib/academy/navigation.ts'),manage=require('../src/lib/academy/management-navigation.ts');
 const base='/professionals/'+ids.professional,back=base+'?tab=courses&interestedPage=3&savedPage=2';
 assert.equal(nav.academyProfileReturn(back,base),back);
 for(const raw of [back+'&savedPage=2',back+'&peoplePage=2',back+'#x',back.replace('savedPage=2','savedPage=0'),back.replace('tab=courses','tab=events'),'//evil.test',back+'\\evil'])assert.equal(nav.academyProfileReturn(raw,base),null,raw);
 assert.equal(nav.academyProfileReturn(back,'/professionals/'+ids.other),null);assert.equal(nav.academyProfileReturn(back,null),null);
 assert.equal(new URL(nav.academyDetailHref(ids.course,back,base),'http://local').searchParams.get('returnTo'),back);
 assert.deepEqual(manage.academyManagementReturn(back,base),{href:back,label:'Back to My Courses'});
 console.log('PASS strict authenticated own-profile return context; duplicate, foreign, unrelated, external and malformed contexts rejected');
 for(const role of ['professional','company','training_provider']){
  const actor=ids[role];client=r.client(actor);const data=await own(client,actor,role,{tab:'courses',pages:{}});
  assert.equal(data.sections.some(s=>s.key==='created'),role==='training_provider');
  for(const s of data.sections.filter(s=>s.key!=='created')){assert.equal(s.total,1);assert.equal(s.items[0].courseId,ids.course);assert.equal(s.items[0].courseType,'online_course');}
  const ownerBase=role==='professional'?base:role==='company'?'/companies/'+ids.companyEntity:'/training-providers/'+ids.providerEntity;
  const tree=view({data,baseHref:ownerBase,ownerId:actor,selection:{tab:'courses',pages:{saved:2}}}),nodes=els(tree);
  const actions=nodes.filter(e=>e.type?.name==='EventActivityAction');assert.equal(actions.length,2);assert.ok(actions.every(e=>e.props.itemLabel==='course'&&e.props.viewerId===actor));
  assert.equal(nodes.some(e=>e.props?.children==='+ Create course'),role==='training_provider');
  assert.ok(nodes.some(e=>e.props?.href?.startsWith('/academy/'+ids.course+'?returnTo=')));
  if(role==='training_provider'){const created=data.sections.find(s=>s.key==='created');assert.equal(created.total,2);assert.ok(created.items.find(x=>x.id===ids.draftCourse).href.includes('item='+ids.draftCourse));}
 }
 for(const actor of [null,ids.other])assert.equal(await own(r.client(actor),ids.professional,'professional',{tab:'courses',pages:{}}),null);
 assert.equal(await own(r.client(ids.inactive),ids.inactive,'professional',{tab:'courses',pages:{}}),null);
 await assert.rejects(()=>own(r.client(ids.professional,{failTable:'saved_items'}),ids.professional,'professional',{tab:'courses',pages:{}}));
 console.log('PASS role-specific private Courses, totals, exact draft editor, action identity and recoverable read failure');
 await r.idle();await db.exec('reset role');
 await db.query("insert into public.course_events(id,training_provider_id,created_by_profile_id,title,description,type,status)select ('a0050000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,$1,$2,'A05 paged '||i,'Course description with sufficient detail for the Academy profile pagination test.','webinar','published' from generate_series(1,24)i",[ids.providerEntity,ids.training_provider]);
 await db.query("insert into public.saved_items(profile_id,item_type,course_event_id)select $1,'course_event',id from public.course_events where title like 'A05 paged%'",[ids.professional]);
 await db.query("insert into public.course_event_interests(profile_id,course_event_id)select $1,id from public.course_events where title like 'A05 paged%'",[ids.professional]);
 client=r.client(ids.professional);
 const read=pages=>own(client,ids.professional,'professional',{tab:'courses',pages});
 const first=await read({}),second=await read({saved:2,interested:2}),empty=await read({saved:9999});
 for(const key of ['saved','interested']){const a=first.sections.find(s=>s.key===key),b=second.sections.find(s=>s.key===key);assert.equal(a.total,25);assert.equal(a.items.length,20);assert.equal(a.hasMore,true);assert.equal(b.items.length,5);assert.equal(b.hasMore,false);assert.ok(a.items.every(x=>!b.items.some(y=>x.id===y.id)));}
 assert.equal(empty.sections.find(s=>s.key==='saved').items.length,0);assert.equal(empty.sections.find(s=>s.key==='saved').total,25);
 // Real PostgREST reports PGRST103 when exact-count offsets exceed the last row.
 const offsetClient=r.client(ids.professional);const from=offsetClient.from.bind(offsetClient);offsetClient.from=t=>{const q=from(t),range=q.range.bind(q);q.range=(a,b)=>a>100?Promise.resolve({data:null,error:{code:'PGRST103'}}):range(a,b);return q};
 const recovered=await own(offsetClient,ids.professional,'professional',{tab:'courses',pages:{saved:9999,interested:9999}});assert.ok(recovered.sections.every(s=>s.total===25&&s.items.length===0));
 const save=require('../src/app/api/academy/[courseEventId]/save/route.ts'),interest=require('../src/app/api/academy/[courseEventId]/interest/route.ts');
 for(const [key,route]of [['saved',save],['interested',interest]]){const item=second.sections.find(s=>s.key===key).items[0];const response=await route.DELETE(new Request('http://local/api/academy/'+item.courseId,{method:'DELETE',headers:{'X-Weldoo-Viewer':ids.professional}}),{params:Promise.resolve({courseEventId:item.courseId})});assert.equal(response.status,200);assert.equal((await read({})).sections.find(s=>s.key===key).total,24);}
 assert.equal((await r.as(ids.professional,'select count(*)::int n from public.saved_items where profile_id=$1 and course_event_id=$2',[ids.professional,ids.event])).rows[0].n,1);
 console.log('PASS SQL pagination20+1, stable disjoint pages/counts, oversized-page recovery and actual removal APIs preserving Event saves');
 const page=require('../src/app/(community)/academy/[courseEventId]/page.tsx');auth={profileId:ids.professional,profileType:'professional',status:'active',onboardingCompleted:true,publicProfileHref:base};
 let tree=await page.default({params:Promise.resolve({courseEventId:ids.course}),searchParams:Promise.resolve({returnTo:back})});assert.ok(els(tree).some(e=>e.props?.href===back&&e.props?.children?.includes?.('Back to My Courses')));
 auth={...auth,publicProfileHref:'/professionals/'+ids.other};tree=await page.default({params:Promise.resolve({courseEventId:ids.course}),searchParams:Promise.resolve({returnTo:back})});assert.ok(!els(tree).some(e=>e.props?.href===back));
 console.log('PASS rendered detail restores own Courses page context and rejects another viewer’s private return');
 }finally{await db.close()}})().catch(e=>{console.error(e);process.exitCode=1});
