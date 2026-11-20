/* eslint-disable @typescript-eslint/no-require-imports -- Real Events queries with disposable PostgreSQL/RLS and rendered cards. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(name,...args){return resolve.call(this,name.startsWith('@/')?root+'/src/'+name.slice(2):name,...args)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let activeClient;
Module._load=function(name,...args){if(name==='@/lib/auth/session')return{get getAppShellIdentity(){return this.getAppShellAuth},getAppShellAuth:async()=>undefined};if(name==='@/components/app/app-shell')return{AppShell(){}};if(name==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>activeClient};return load.call(this,name,...args)};
(async()=>{
 const review=await require('./test-support/profile-tabs-db.cjs').createReviewDb(),{db,ids}=review;
 const {getEventsListing,parseEventFilters,getEventsHref,getPublishedAcademyItemById}=require(root+'/src/lib/academy/queries.ts');
 const {getEventDatePresentation,getEventLocation}=require(root+'/src/lib/events/presentation.ts');
 const {EventsResults}=require(root+'/src/components/events/events-results.tsx');
 const {EventCard}=require(root+'/src/components/events/events-listing.tsx');
 const {EventsLoading}=require(root+'/src/components/events/events-loading.tsx');
 const {renderToStaticMarkup}=require('react-dom/server'),React=require('react');
 try{
  await db.query("insert into public.course_events(id,training_provider_id,created_by_profile_id,type,title,description,online_url,location,status,starts_at,ends_at,topics)values('44000000-0000-4000-8000-000000000005',$1,$2,'sector_event','Remote inspection forum','Online event for local validation.','https://example.test/meeting','Girona, Spain','published','2026-10-31T23:30:00Z','2026-11-02T10:00:00Z',array['inspection']),('44000000-0000-4000-8000-000000000006',$1,$2,'sector_event','Undated forum','The event date will follow soon.',null,null,'published',null,null,array[]::text[])",[ids.providerEntity,ids.training_provider]);
  for(const actor of [null,ids.professional,ids.company,ids.training_provider]){
   const log=[],client=review.client(actor,{log});
   const all=await getEventsListing(client,{});assert.equal(all.items.length,3);assert.equal(all.items[0].title,'Remote inspection forum');assert.equal(all.items.at(-1).title,'Undated forum');
   assert.ok(all.items.every(x=>x.type==='sector_event'&&x.provider.id===ids.providerEntity&&x.provider.name==='Local welding centre'));assert.ok(!all.items.some(x=>x.id===ids.draftEvent||x.id===ids.course));assert.equal(log[0].range[1],99);
   const virtual=await getEventsListing(client,{mode:'virtual'});assert.equal(virtual.items.length,1);assert.equal(getEventLocation(virtual.items[0]),'Online');
   assert.equal((await getEventsListing(client,{mode:'in_person'})).items.length,2);
   assert.equal((await getEventsListing(client,{topic:'inspection'})).items.length,1);
   assert.equal((await getEventsListing(client,{query:'Remote',location:'Girona'})).items.length,1);
   assert.equal((await getEventsListing(client,{topic:'not-present'})).items.length,0);
   assert.equal(await getPublishedAcademyItemById(client,ids.draftEvent),null);
   assert.equal((await getPublishedAcademyItemById(client,ids.event)).id,ids.event);
   console.log('PASS Events '+(actor?.slice(-1)??'visitor')+': published events only, organizer entity, chronological/null-last ordering, bounded reads, existing modes/search/topic/location and detail visibility');
  }
  const item=(await getEventsListing(review.client(null),{})).items[0];
  let html=renderToStaticMarkup(React.createElement(EventCard,{item}));assert.ok(html.includes('/events/'+item.id));assert.ok(!html.includes('/training-providers/'+ids.providerEntity));assert.ok(!html.includes('Local welding centre'));assert.ok(html.includes('Virtual'));assert.ok(html.includes('31.10.2026 – 02.11.2026'));assert.ok(html.includes('Online'));assert.ok(!html.includes('More actions'));assert.ok(!/attendees|spots left|registered/i.test(html));
  html=renderToStaticMarkup(React.createElement(EventCard,{item:{...item,starts_at:'invalid',ends_at:'invalid',provider:null,location:' ',online_url:null,title:'Long title '.repeat(50)}}));assert.ok(html.includes('Date TBC'));assert.ok(!html.includes('Organizer TBC'));assert.ok(html.includes('In person'));assert.ok(html.includes('Location TBC'));assert.ok(!html.includes('/training-providers/'));
  assert.deepEqual(getEventDatePresentation(null,null),{label:'Date TBC',day:'--',month:'TBC'});assert.equal(getEventDatePresentation('2026-10-31T23:30:00Z','2026-10-31T23:59:00Z').label,'31.10.2026');assert.equal(getEventDatePresentation('2026-10-31T23:30:00Z','invalid').label,'31.10.2026');assert.equal(getEventDatePresentation('2026-10-31T23:30:00Z','2026-10-30T10:00:00Z').label,'31.10.2026');
  const formerTz=process.env.TZ;for(const tz of ['Pacific/Kiritimati','America/Los_Angeles','UTC']){process.env.TZ=tz;assert.equal(getEventDatePresentation(item.starts_at,item.ends_at).day,'31')}if(formerTz===undefined)delete process.env.TZ;else process.env.TZ=formerTz;
  assert.deepEqual(parseEventFilters({q:['first','second'],mode:['virtual'],location:['x'],topic:['x']}),{query:undefined,mode:undefined,location:undefined,topic:undefined});
  activeClient=review.client(ids.professional,{failTable:'course_events'});const failure=renderToStaticMarkup(await EventsResults({filters:{topic:'inspection',mode:'virtual'}}));assert.ok(failure.includes('Could not load events'));assert.ok(failure.includes('/events?mode=virtual&amp;topic=inspection'));assert.ok(!failure.includes('events found'));
  activeClient=review.client(ids.professional);const success=await EventsResults({filters:{mode:'virtual'}});assert.equal(success.props.initialMode,'virtual');assert.equal(success.props.items.length,3);
  activeClient=review.client(null);const detail=await require(root+'/src/app/(community)/events/[courseEventId]/page.tsx').default({params:Promise.resolve({courseEventId:item.id})});const text=t=>t==null?'':typeof t==='string'||typeof t==='number'?String(t):Array.isArray(t)?t.map(text).join(' '):text(t.props?.children);assert.ok(text(detail).includes('31.10.2026 – 02.11.2026'));
  const selection=require(root+'/src/lib/events/filters.ts').parseEventSelection({q:'Remote',mode:'virtual',month:'2026-11'});
  const legacy=require(root+'/src/components/events/events-legacy-listing.tsx').EventsLegacyListing({items:[item],selection});
  const listing=legacy.props.children[1];assert.equal(listing.props.returnHref,'/events?q=Remote&mode=virtual&month=2026-11');
  const card=renderToStaticMarkup(React.createElement(EventCard,{item,returnHref:listing.props.returnHref}));assert.ok(card.includes('returnTo=%2Fevents%3Fq%3DRemote%26mode%3Dvirtual%26month%3D2026-11'));
  assert.equal(require(root+'/src/lib/events/profile-navigation.ts').eventDetailNavigation(listing.props.returnHref).href,listing.props.returnHref);
  assert.equal(getEventsHref(parseEventFilters({q:' Remote ',mode:'virtual'})),'/events?q=Remote&mode=virtual');assert.ok(renderToStaticMarkup(React.createElement(EventsLoading)).includes('Loading events…'));
  console.log('PASS rendered cards: V23 detail link/type badge and no organizer link, absent media/date/location, long text, stable UTC dates, no invented attendance; recoverable failure preserves URL and loading has a status');
 }finally{await review.idle();await db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
