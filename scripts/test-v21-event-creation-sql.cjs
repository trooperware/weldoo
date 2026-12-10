/* eslint-disable @typescript-eslint/no-require-imports -- Real event creation route, validation and PostgreSQL/RLS in a disposable database. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),crypto=require('node:crypto'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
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

 const {POST}=require(root+'/src/app/api/events/route.ts'),{eventCreateSchema,eventCreatePayload}=require(root+'/src/lib/validators/event-create.ts');
 const base={mode:'in_person',title:'Local creation review event',description:'A genuine event for local creation validation.',status:'draft'};
 const request=(extra={},id=crypto.randomUUID(),viewer=ids.training_provider)=>{const f=new FormData();for(const[k,v]of Object.entries({...base,...extra}))f.set(k,v);return new Request('http://localhost/api/events',{method:'POST',body:f,headers:{'X-Weldoo-Viewer':viewer,'X-Weldoo-Event-Request':id}})};
 const admin=async(sql,params=[])=>{await r.idle();await db.exec('reset role');return db.query(sql,params)};
 const row=async id=>(await r.as(ids.training_provider,'select * from public.course_events where id=$1',[id])).rows[0];
 try{
  process.env.WELDOO_EVENTS_DISCOVERY_V21_ENABLED='true';
  for(const[actor,expected]of [[null,401],[ids.professional,403],[ids.company,200],[ids.inactive,403],[ids.pending,403]]){activeClient=r.client(actor);assert.equal((await POST(request({},crypto.randomUUID(),actor??""))).status,expected)}
  activeClient=r.client(ids.training_provider);assert.equal((await POST(request({},crypto.randomUUID(),ids.company))).status,409);
  for(const update of ["onboarding_completed=false","status='deactivated'","profile_type='professional'"]){await admin('update public.profiles set '+update+' where id=$1',[ids.training_provider]);assert.equal((await POST(request())).status,403);await admin("update public.profiles set onboarding_completed=true,status='active',profile_type='training_provider' where id=$1",[ids.training_provider]);}
  for(const input of [{courseEventId:ids.event},{training_provider_id:ids.providerEntity},{created_by_profile_id:ids.professional},{type:'online_course'},{mode:'webinar'},{status:'archived'},{title:'ab'},{description:'short'},{startDate:'2026-02-30'},{startDate:'2101-01-01'},{startTime:'24:00'},{startDate:'2026-11-08',endDate:'2026-11-07'},{startDate:'2026-11-08',startTime:'12:00',endTime:'11:00'},{endDate:'2026-11-08'},{capacity:'1e3'},{capacity:'0'},{capacity:'2147483648'},{priceText:'x'.repeat(81)},{topics:Array(25).fill('topic').join(',')},{onlineUrl:'https://example.test/meeting'},{location:'Online'},{externalRegistrationUrl:'https://u:p@example.test'},{status:'published'},{mode:'virtual',status:'published',startDate:'2026-11-08'},{mode:'virtual',onlineUrl:'javascript:alert(1)'},{eventCountry:'invalid'}])assert.equal((await POST(request(input))).status,400,JSON.stringify(input));
  for(const invalidId of ['bad-id',''])assert.equal((await POST(request({},invalidId))).status,400);
  let duplicate=request();let f=await duplicate.formData();f.append('title','Repeated');assert.equal((await POST(new Request('http://localhost/api/events',{method:'POST',body:f,headers:{'X-Weldoo-Event-Request':crypto.randomUUID()}}))).status,400);
  console.log('PASS all actor/session denials, immutable organizer/type, strict fields, dates/times, URL schemes, publication requirements, price/capacity and bounded lists');
  await admin("update public.profiles set profile_type='training_provider' where id=$1",[ids.other]);activeClient=r.client(ids.other);assert.equal((await POST(request({},crypto.randomUUID(),ids.other))).status,403);activeClient=r.client(ids.training_provider);
  assert.equal((await POST(request({},ids.course))).status,409);
  const id=crypto.randomUUID();let response=await POST(request({startTime:'09:00',endTime:'17:00'},id));assert.equal(response.status,200);let receipt=await response.json();assert.equal(receipt.publicationStatus,'draft');let saved=await row(id);assert.equal(saved.type,'sector_event');assert.equal(saved.training_provider_id,ids.providerEntity);assert.equal(saved.created_by_profile_id,ids.training_provider);assert.equal(saved.starts_at,null);assert.equal(saved.ends_at,null);assert.equal((await r.as(null,'select id from public.course_events where id=$1',[id])).rows.length,0);
  response=await POST(request({title:'Changed after an uncertain response',status:'published',startDate:'2026-11-08'},id));receipt=await response.json();assert.equal(receipt.publicationStatus,'draft');assert.equal(receipt.title,base.title);assert.ok(receipt.message.includes('already saved'));assert.equal((await row(id)).title,base.title);
  const concurrentId=crypto.randomUUID();const responses=await Promise.all([POST(request({},concurrentId)),POST(request({},concurrentId))]);assert.ok(responses.every(x=>x.status===200));assert.equal((await admin('select count(*)::int n from public.course_events where id=$1',[concurrentId])).rows[0].n,1);
  const publicId=crypto.randomUUID();response=await POST(request({status:'published',startDate:'2026-11-08',startTime:'09:00',endTime:'17:00',eventCountry:'ES',eventCity:'Girona',eventLanguage:'ca',topics:'Inspection, TIG',agenda:'10:00 Welcome\n11:00 Workshop',capacity:'50',priceText:'Free',externalRegistrationUrl:'https://example.test/register'},publicId));assert.equal(response.status,200);saved=await row(publicId);assert.equal(new Date(saved.starts_at).toISOString(),'2026-11-08T09:00:00.000Z');assert.equal(new Date(saved.ends_at).toISOString(),'2026-11-08T17:00:00.000Z');assert.equal(saved.price_text,'Free');assert.equal(saved.capacity,50);assert.equal(saved.event_city,'Girona');assert.deepEqual(saved.topics,['Inspection','TIG']);assert.equal((await r.as(null,'select id from public.course_events where id=$1',[publicId])).rows.length,1);
  const virtualId=crypto.randomUUID();assert.equal((await POST(request({mode:'virtual',status:'published',startDate:'2028-02-29',startTime:'23:00',endDate:'2028-03-01',endTime:'01:00',onlineUrl:'https://example.test/meeting',eventCountry:'ES',eventCity:'Girona',eventLanguage:'en'},virtualId))).status,200);saved=await row(virtualId);assert.equal(saved.location,'Online');assert.equal(saved.online_url,'https://example.test/meeting');assert.equal(saved.event_country,null);assert.equal(saved.event_city,null);assert.equal(saved.event_language,'en');
  // An existing foreign ID must never disclose a receipt or update the other centre's row.
  await admin("update public.profiles set profile_type='training_provider' where id=$1",[ids.other]);const foreign='22000000-0000-4000-8000-000000000007',foreignId=crypto.randomUUID();await admin("insert into public.training_providers(id,owner_profile_id,name)values($1,$2,'Foreign centre')",[foreign,ids.other]);await admin("insert into public.course_events(id,training_provider_id,created_by_profile_id,type,title,description,status)values($1,$2,$3,'sector_event','Foreign draft','Private foreign description.','draft')",[foreignId,foreign,ids.other]);response=await POST(request({},foreignId));assert.equal(response.status,409);assert.ok(!(await response.text()).includes('Foreign draft'));
  assert.equal(eventCreatePayload(eventCreateSchema.parse(base),false).price_text,'Free');
  const before=process.env.TZ;for(const tz of ['UTC','Pacific/Kiritimati','America/Los_Angeles']){process.env.TZ=tz;const payload=eventCreatePayload(eventCreateSchema.parse({...base,startDate:'2026-11-08',startTime:'09:30',endDate:'2026-11-09',endTime:'10:00'}),true);assert.equal(payload.starts_at,'2026-11-08T09:30:00.000Z');assert.equal(payload.ends_at,'2026-11-09T10:00:00.000Z')}if(before===undefined)delete process.env.TZ;else process.env.TZ=before;
  console.log('PASS private drafts, real published fields/visibility, virtual and in-person mapping, same-day/overnight/leap dates, UTC across timezones, repeated and concurrent requests create once without overwriting or leaking a foreign receipt');
  for(const table of ['profiles','training_providers','course_events']){activeClient=r.client(ids.training_provider,{failTable:table});assert.equal((await POST(request())).status,503)}
  const client=r.client(ids.training_provider);let loseResponse=true;activeClient={...client,from(table){const q=client.from(table);if(table==='course_events'){const insert=q.insert;q.insert=(...args)=>{insert.apply(q,args);const then=q.then;q.then=(resolve,reject)=>then.call(q,v=>v).then(result=>{if(loseResponse&&!result.error){loseResponse=false;return{data:null,error:{code:'08006',message:'Lost response after committing'}}}return result}).then(resolve,reject);return q;}}return q;}};const retryId=crypto.randomUUID();assert.equal((await POST(request({},retryId))).status,503);assert.equal((await POST(request({},retryId))).status,200);assert.equal((await row(retryId)).title,base.title);
  activeClient=r.client(ids.training_provider);process.env.WELDOO_EVENTS_DISCOVERY_V21_ENABLED='false';assert.equal((await POST(request({eventCity:'Girona'}))).status,400);assert.equal((await POST(request())).status,200);
  const page=require(root+'/src/app/(community)/events/create/page.tsx').default;const own=`/training-providers/${ids.providerEntity}`;auth={profileId:ids.training_provider,profileType:'training_provider',status:'active',onboardingCompleted:true,publicProfileHref:own};
  process.env.WELDOO_EVENTS_DISCOVERY_V21_ENABLED='true';let tree=await page({searchParams:Promise.resolve({returnTo:own+'?tab=events&createdPage=2'})});let props=nodes(tree).find(n=>n.props?.viewerId)?.props;assert.equal(props.returnHref,own+'?tab=events&createdPage=2');assert.equal(props.provider.id,ids.providerEntity);assert.equal(props.metadataEnabled,true);
  tree=await page({searchParams:Promise.resolve({returnTo:'https://evil.test/'})});assert.equal(nodes(tree).find(n=>n.props?.viewerId).props.returnHref,'/events');
  auth={...auth,profileType:'professional'};
  await assert.rejects(()=>page({}),/NEXT_REDIRECT/);
  auth={...auth,profileId:ids.company,profileType:'company',publicProfileHref:'/companies/'+ids.companyEntity};
  activeClient=r.client(ids.company);
  const companyPage=await page({searchParams:Promise.resolve({})});
  assert.equal(nodes(companyPage).find(n=>n.props?.viewerId).props.provider.id,ids.companyEntity);
  // The initial HTML must not accept edits or a native submit before hydration.
  const {createElement}=require('react');
  const {renderToStaticMarkup}=require('react-dom/server');
  const {AppRouterContext}=require('next/dist/shared/lib/app-router-context.shared-runtime');
  for(const pageTree of [tree,companyPage]){
   const editor=nodes(pageTree).find(n=>n.props?.viewerId);
   const html=renderToStaticMarkup(createElement(AppRouterContext.Provider,{value:{}},editor));
   assert.match(html,/<form[^>]*aria-busy="true"/);
   assert.match(html,/<fieldset[^>]*disabled=""[^>]*>[^]*?id="event-title"/);
   const actions=html.match(/<button[^>]*type="submit"[^>]*>/g)??[];
   assert.equal(actions.length,2);
   for(const action of actions)assert.match(action,/disabled=""/);
  }
  console.log('PASS initial Company and School event forms wait for hydration');
  auth=undefined;await assert.rejects(()=>page({}),e=>e.digest.includes('/auth/sign-in?redirectTo='));
  auth={profileId:ids.training_provider,profileType:'training_provider',status:'active',onboardingCompleted:true,publicProfileHref:own};activeClient=r.client(ids.training_provider,{failTable:'training_providers'});tree=await page({searchParams:Promise.resolve({returnTo:'/events?view=calendar&month=2026-11&country=ES'})});assert.ok(text(tree).includes('Could not load event creation'));assert.ok(nodes(tree).some(n=>n.props?.href?.includes('returnTo=')));
  console.log('PASS recoverable errors including a committed write with lost response, flag-off operation, protected create page, own-profile/public-filter returns and retry context');
 }finally{delete process.env.WELDOO_EVENTS_DISCOVERY_V21_ENABLED;await r.idle();await db.close()}
 const legacy=await require('./test-support/profile-tabs-db.cjs').createReviewDb();try{await legacy.db.exec(fs.readFileSync(root+'/src/db/migrations/0023_academy_management_access.sql','utf8'));activeClient=legacy.client(legacy.ids.training_provider);const response=await POST(request());assert.equal(response.status,200);console.log('PASS creation on the base schema without optional migration 0022');}finally{await legacy.idle();await legacy.db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
