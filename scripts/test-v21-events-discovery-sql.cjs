/* eslint-disable @typescript-eslint/no-require-imports -- Discovery pagination, calendar, metadata writes and real PostgreSQL/RLS. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(name,...args){return resolve.call(this,name.startsWith('@/')?root+'/src/'+name.slice(2):name,...args)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let activeClient;
Module._load=function(name,...args){
 if(name==='@/lib/time/request-zone')return {requestZone:async()=> 'UTC'};
 if(name==='@/components/app/viewer-zone')return {useViewerZone:()=> 'UTC'};
 if(name==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>activeClient};return load.call(this,name,...args)};
(async()=>{
 const review=await require('./test-support/events-db.cjs').createEventsDb(),{db,ids}=review;
 await db.exec('alter table course_events add column company_id uuid references companies(id)');
 const {parseEventSelection,eventDiscoveryHref,shiftMonth,isDate,eventReturnHref}=require(root+'/src/lib/events/filters.ts');
 const {getEventDiscovery}=require(root+'/src/lib/events/queries.ts');
 const {EventsDiscoveryResults}=require(root+'/src/components/events/events-discovery-results.tsx');
 const {getEventDatePresentation}=require(root+'/src/lib/events/presentation.ts');
 const text=t=>t==null?'':typeof t==='string'||typeof t==='number'?String(t):Array.isArray(t)?t.map(text).join(' '):text(t.props?.children);
 const selection=p=>parseEventSelection(p,new Date('2026-10-17T12:00:00Z'));
 try{
  await db.query("insert into public.course_events(id,training_provider_id,created_by_profile_id,type,title,description,status,starts_at,event_country,event_city,event_language)select ('88000000-0000-4000-8000-'||right(md5('e02-bulk-'||i),12))::uuid,$1,$2,'sector_event','Bulk welding event '||i,'A real test fixture for event discovery.','published','2026-11-08T12:00:00Z','ES','Madrid','es' from generate_series(1,1205)i",[ids.providerEntity,ids.training_provider]);
  const add=async(id,title,start,end,online,country,city,language,status='published')=>db.query("insert into public.course_events(id,training_provider_id,created_by_profile_id,type,title,description,status,starts_at,ends_at,online_url,event_country,event_city,event_language)values($1,$2,$3,'sector_event',$4,'A real test fixture for event discovery.',$5,$6,$7,$8,$9,$10,$11)",[id,ids.providerEntity,ids.training_provider,title,status,start,end,online,country,city,language]);
  const id=n=>'66000000-0000-4000-8000-'+String(n).padStart(12,'0');
  await add(id(1),'Remote late result','2026-11-29T23:00:00Z',null,'https://example.test/meeting','DE','Berlin','en');
  await add(id(2),'Cross month','2026-10-31T23:30:00Z','2026-11-02T00:00:00Z',null,'FR','Paris','fr');
  await add(id(3),'Cross year','2026-12-31T23:30:00Z','2027-01-02T00:00:00Z',null,'IT','Roma','it');
  await add(id(4),'Leap day','2028-02-29T00:00:00Z',null,null,'NL','Utrecht','nl');
  await add(id(5),'No date',null,null,null,null,null,null);
  await add(id(6),'Hidden private metadata','2026-11-08T10:00:00Z',null,null,'US','Private city','pt','draft');
  await add(id(7),'Literal 100%_ (and), quote \' " \\ value','2026-11-15T10:00:00Z',null,null,null,null,null);
  await db.query("update public.course_events set event_country='GB',event_language='de' where id=$1",[ids.course]);
  await db.query("update public.profiles set profile_type='training_provider' where id=$1",[ids.connected]);
  await db.query("insert into public.training_providers(id,owner_profile_id,name)values('22000000-0000-4000-8000-000000000004',$1,'Foreign training centre')",[ids.connected]);
  await db.query("insert into public.course_events(id,training_provider_id,created_by_profile_id,type,title,description,status)values($1,'22000000-0000-4000-8000-000000000004',$2,'sector_event','Foreign private event','Private fixture for ownership denial.','draft')",[id(8),ids.connected]);
  const combined={q:'Bulk',country:'ES',city:'madrid',language:'es',mode:'in_person',from:'2026-11-01',to:'2026-11-30'};
  for(const actor of [null,ids.professional,ids.company,ids.training_provider]){
   const client=review.client(actor),first=await getEventDiscovery(client,selection(combined)),second=await getEventDiscovery(client,selection({...combined,page:'2'})),last=await getEventDiscovery(client,selection({...combined,page:'101'}));
   assert.equal(first.totalCount,1205);assert.equal(first.items.length,12);assert.equal(last.items.length,5);assert.equal(new Set([...first.items,...second.items].map(x=>x.id)).size,24);assert.deepEqual((await getEventDiscovery(client,selection(combined))).items.map(x=>x.id),first.items.map(x=>x.id));
   assert.ok(first.items.every(x=>x.provider.id===ids.providerEntity&&!('created_by_profile_id' in x)));assert.ok(!first.countries.includes('US'));assert.ok(!first.countries.includes('GB'));assert.ok(!first.languages.includes('pt'));assert.ok(!first.languages.includes('de'));assert.ok(!first.cities.includes('Private city'));
   const cal=await getEventDiscovery(client,selection({...combined,view:'calendar',month:'2026-11',page:'2'}));assert.equal(cal.totalCount,1205);assert.equal(cal.monthCount,1205);assert.equal(cal.days.length,1);assert.equal(cal.days[0].count,1205);assert.equal(cal.days[0].events.length,3);
   const remote=await getEventDiscovery(client,selection({mode:'virtual',country:'DE',city:'Berlin',language:'en'}));assert.equal(remote.totalCount,1);assert.equal(remote.items[0].id,id(1));assert.deepEqual(remote.cities,['Berlin']);
   const empty=await getEventDiscovery(client,selection({country:'DE',language:'es'}));assert.equal(empty.totalCount,0);
   console.log('PASS Events '+(actor?.slice(-1)??'visitor')+': combined filters before 12-row pagination, 1,205 matches, stable pages, complete month/day counts, no drafts/courses/private facets, late virtual result');
  }
  // Exercise the real paged GET route against PostgreSQL, independently of management POST.
  process.env.WELDOO_EVENTS_DISCOVERY_V21_ENABLED='true';activeClient=review.client(null);
  const listRoute=require(root+'/src/app/api/events/route.ts').GET;
  const requestPage=p=>listRoute(new Request('http://localhost/api/events?'+new URLSearchParams(p)));
  const responses=[];for(const page of ['1','2','101']){const response=await requestPage({...combined,page});assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'private, no-store');responses.push(await response.json());}
  assert.deepEqual(responses.map(x=>x.items.length),[12,12,5]);assert.equal(new Set(responses.slice(0,2).flatMap(x=>x.items.map(i=>i.id))).size,24);assert.ok(responses.every(x=>x.totalCount===1205));
  for(const bad of [{page:'0'},{page:'10001'},{q:['a','b']},{view:'calendar'},{from:'invalid'}]){const params=new URLSearchParams();for(const[k,v]of Object.entries(bad))for(const x of Array.isArray(v)?v:[v])params.append(k,x);assert.equal((await listRoute(new Request('http://localhost/api/events?'+params))).status,400);}
  activeClient=review.client(null,{failRpc:true});assert.equal((await requestPage({page:'2'})).status,503);
  process.env.WELDOO_EVENTS_DISCOVERY_V21_ENABLED='false';assert.equal((await requestPage({page:'2'})).status,503);delete process.env.WELDOO_EVENTS_DISCOVERY_V21_ENABLED;
  console.log('PASS paged Events GET: published filtered 12/12/5 results, stable IDs, bounded input, private cache, disabled rollout and recoverable read failures');
  const client=review.client(null);
  const { EventsCalendar } = require(root + '/src/components/events/events-calendar.tsx');
  const { renderToStaticMarkup } = require('react-dom/server');
  const { parse } = require('next/dist/compiled/node-html-parser');
  const { EventsFilters } = require(root + '/src/components/events/events-filters.tsx');
  const { createElement } = require('react');
  const { AppRouterContext } = require('next/dist/shared/lib/app-router-context.shared-runtime');
  for (const view of ['grid', 'calendar']) {
    const filters = createElement(EventsFilters, {
      selection: selection({view}), countries: ['ES'], cities: ['Barcelona'], languages: ['es'],
    });
    const form = parse(renderToStaticMarkup(createElement(AppRouterContext.Provider, {value: {}}, filters)));
    const triggers = form.querySelectorAll('.calendar-filter > button');
    assert.deepEqual(triggers.map(button => button.getAttribute('aria-label')), ['Type', 'Date', 'Country', 'City', 'Language']);
    for (const button of triggers) {
      assert.equal(button.getAttribute('aria-expanded'), 'false');
      assert.equal(button.hasAttribute('aria-haspopup'), false, 'Do not default to a modal on desktop');
      assert.ok(button.hasAttribute('disabled'), 'Do not accept clicks until the browser has selected the layout');
    }
  }
  console.log('PASS grid and calendar share all five dropdown triggers before hydration');
  const month = selection({ ...combined, view: 'calendar', month: '2026-11', page: '2' });
  const calendar = await getEventDiscovery(client, month);
  const markup = parse(renderToStaticMarkup(EventsCalendar({ selection: month, result: calendar })));
  const links = markup.querySelectorAll('li[aria-label="2026-11-08"] a');
  const overflow = links.find(link => link.textContent.trim() === '+1202 more');
  assert.ok(overflow, 'A full calendar cell links to all events on the day');
  const day = selection(Object.fromEntries(new URL(overflow.getAttribute('href'), 'http://localhost').searchParams));
  assert.equal(day.view, 'grid');
  assert.equal(day.page, 1);
  assert.equal(day.month, month.month);
  assert.deepEqual(day.filters, { ...month.filters, from: '2026-11-08', to: '2026-11-08', startsOn: '2026-11-08' });
  assert.equal((await getEventDiscovery(client, day)).totalCount, calendar.days[0].count);
  const cross=await getEventDiscovery(client,selection({q:'Cross month',view:'calendar',month:'2026-11'}));assert.deepEqual(cross.days,[]);
  const clipped=await getEventDiscovery(client,selection({q:'Cross month',view:'calendar',month:'2026-10',from:'2026-11-01'}));assert.equal(clipped.monthCount,0);assert.equal(clipped.days.length,0);
  const endBoundary=await getEventDiscovery(client,selection({q:'Cross month',from:'2026-11-02'}));assert.equal(endBoundary.totalCount,0);
  const instant=await getEventDiscovery(client,selection({q:'Leap day',from:'2028-02-29',to:'2028-02-29',view:'calendar',month:'2028-02'}));assert.equal(instant.days[0].day,'2028-02-29');
  const nextYear=await getEventDiscovery(client,selection({q:'Cross year',view:'calendar',month:'2027-01'}));assert.deepEqual(nextYear.days,[]);
  assert.equal((await getEventDiscovery(client,selection({q:'No date',view:'calendar'}))).undatedCount,1);assert.equal((await getEventDiscovery(client,selection({q:'No date',from:'2026-01-01'}))).totalCount,0);
  for(const query of ['100%_','(and),','quote \' " \\'])assert.equal((await getEventDiscovery(client,selection({q:query}))).totalCount,1);
  assert.equal(getEventDatePresentation('2026-10-31T23:30:00Z','2026-11-02T00:00:00Z').label,'31.10.2026 – 01.11.2026');assert.equal(shiftMonth('2026-12',1),'2027-01');assert.equal(shiftMonth('2027-01',-1),'2026-12');
  for(const params of [{mode:'x'},{from:'2026-02-30'},{to:'2026-13-01'},{month:'2026-13'},{from:'2026-11-02',to:'2026-11-01'},{page:'0'},{page:'10001'},{page:'1e2'},{country:'Spain'},{language:'xx'},{q:['one','two']},{q:'x'.repeat(121)}])assert.equal(selection(params).invalid,true,JSON.stringify(params));
  for(const unsafe of ['https://example.test/events','//example.test/events','/settings','/events?from=bad',['/events']])assert.equal(eventReturnHref(unsafe),'/events');assert.ok(eventReturnHref('/events?mode=virtual&month=2026-11&page=2').includes('page=2'));
  assert.equal(isDate('2026-13-01'),false);assert.equal(isDate('2028-02-29'),true);
  const href=eventDiscoveryHref(selection({...combined,view:'calendar',month:'2026-12'}));assert.ok(href.includes('month=2026-12'));const round=selection(Object.fromEntries(new URL(href,'http://localhost').searchParams));assert.deepEqual(round.filters,selection(combined).filters);
  activeClient=review.client(null,{failRpc:true});const failed=await EventsDiscoveryResults({selection:selection(combined),enabled:true});assert.ok(text(failed).includes('Could not load events'));assert.ok(text(failed).includes('Try again'));assert.ok(!text(failed).includes('0 events'));
  activeClient=review.client(null);const outside=await EventsDiscoveryResults({selection:selection({...combined,page:'999'}),enabled:true});assert.equal(outside.props.children[1].type.name,'EventsFeed');assert.equal(outside.props.children[1].props.initialResult.items.length,0);
  const log=[];activeClient=review.client(null,{log});assert.ok(text(await EventsDiscoveryResults({selection:selection({from:'invalid'}),enabled:true})).includes('Review your event filters'));assert.equal(log.length,0);assert.ok(text(await EventsDiscoveryResults({selection:selection({country:'ES'}),enabled:false})).includes('not available yet'));assert.equal(log.length,0);
  await assert.rejects(()=>review.as(null,"select public.events_discovery_page(page_number=>0)"));
  const checks=await review.as(null,fs.readFileSync(root+'/src/db/checks/0022_events_discovery_preflight.sql','utf8'));assert.ok(checks.rows.every(x=>x.passed));
  console.log('PASS date overlap, exclusive midnight ends, clipped ranges, leap day, year change, undated events, literal search escaping, invalid/repeated URL values, no reads on invalid/disabled filters and recoverable errors');
  // Actual existing owner endpoint: new details never widen management permissions.
  process.env.WELDOO_EVENTS_DISCOVERY_V21_ENABLED='true';const route=require(root+'/src/app/api/training-provider/academy/route.ts').POST;
  function request(extra={}){const form=new FormData();for(const [k,v]of Object.entries({courseEventId:ids.event,type:'sector_event',title:'Published welding event',description:'An existing event description for owner validation.',status:'published',agenda:'',capacity:'',durationText:'',endsAt:'',externalRegistrationUrl:'',level:'',location:'Girona, Spain',onlineUrl:'',priceText:'',recordingUrl:'',startsAt:'2026-11-15T10:00:00Z',topics:'',weldingProcesses:'',...extra}))form.set(k,v);return new Request('http://localhost/api/training-provider/academy',{method:'POST',body:form})}
  for(const [actor,expected]of [[null,401],[ids.professional,403],[ids.company,404]]){activeClient=review.client(actor);assert.equal((await route(request({eventCountry:'ES',eventCity:'Girona',eventLanguage:'ca'}))).status,expected)}
  activeClient=review.client(ids.training_provider);assert.equal((await route(request({eventCountry:'ES',eventCity:' Girona ',eventLanguage:'ca'}))).status,200);
  let saved=await getEventDiscovery(review.client(null),selection({country:'ES',city:'Girona',language:'ca'}));assert.equal(saved.totalCount,1);assert.equal(saved.items[0].id,ids.event);
  assert.equal((await route(request())).status,200);saved=await getEventDiscovery(review.client(null),selection({country:'ES',city:'Girona',language:'ca'}));assert.equal(saved.totalCount,1);
  assert.equal((await route(request({courseEventId:id(8),eventCountry:'ES'}))).status,404);assert.equal((await route(request({courseEventId:'66000000-0000-4000-8000-999999999999',eventCountry:'ES'}))).status,404);
  assert.equal((await route(request({eventCountry:'xx'}))).status,400);assert.equal((await route(request({eventCity:'x'.repeat(121)}))).status,400);
  process.env.WELDOO_EVENTS_DISCOVERY_V21_ENABLED='false';assert.equal((await route(request({eventCountry:'ES'}))).status,400);assert.equal((await route(request())).status,200);
  process.env.WELDOO_EVENTS_DISCOVERY_V21_ENABLED='true';assert.equal((await route(request({eventCountry:'',eventCity:'',eventLanguage:''}))).status,200);assert.equal((await getEventDiscovery(review.client(null),selection({country:'ES',city:'Girona',language:'ca'}))).totalCount,0);
  await assert.rejects(()=>review.as(ids.training_provider,"update public.course_events set event_country='ZZ' where id=$1",[ids.event]));await assert.rejects(()=>review.as(ids.training_provider,"update public.course_events set event_language='xx' where id=$1",[ids.event]));assert.equal((await review.as(ids.professional,"update public.course_events set event_city='Forged' where id=$1 returning id",[ids.event])).rows.length,0);
  console.log('PASS actual provider endpoint: visitor/professional/company denied, owner metadata persists and filters, absent fields preserved, explicit clearing and server validation, rollout off never writes new columns');
 }finally{delete process.env.WELDOO_EVENTS_DISCOVERY_V21_ENABLED;await review.idle();await db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
