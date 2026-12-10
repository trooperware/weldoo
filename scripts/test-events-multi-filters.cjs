/* eslint-disable @typescript-eslint/no-require-imports */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename;
Module._resolveFilename=function(name,...args){return resolve.call(this,name.startsWith('@/')?root+'/src/'+name.slice(2):name,...args)};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {parseEventSelection,eventDiscoveryHref,eventReturnHref,toggleEventFilter}=require('../src/lib/events/filters.ts');
const {getEventDiscovery}=require('../src/lib/events/queries.ts');
(async()=>{
 const selection=parseEventSelection({mode:['virtual','in_person'],country:['ES','FR'],city:['Madrid','Paris'],language:['es','fr'],month:'2090-06'});
 assert.equal(selection.invalid,false);
 const href=eventDiscoveryHref(selection),url=new URL(href,'http://localhost');
 const params=Object.fromEntries([...new Set(url.searchParams.keys())].map(k=>[k,url.searchParams.getAll(k)]).map(([k,v])=>[k,v.length===1?v[0]:v]));
 assert.deepEqual(parseEventSelection(params).filters,selection.filters);assert.equal(eventReturnHref(href),href);
 assert.deepEqual(toggleEventFilter('virtual','in_person'),['virtual','in_person']);assert.equal(toggleEventFilter(['virtual','in_person'],'virtual'),'in_person');assert.equal(toggleEventFilter('in_person','in_person'),undefined);
 assert.equal(parseEventSelection({country:['ES','ES']}).filters.country,'ES');
 for(const invalid of [{country:['ES','BAD']},{mode:['virtual','bad']},{language:['es','xx']},{q:['one','two']},{city:['x'.repeat(121)]}])assert.equal(parseEventSelection(invalid).invalid,true);
 const r=await require('./test-support/events-db.cjs').createEventsDb(),{db,ids}=r;
 try {
  for(const file of ['0074_events_hide_past.sql','0075_events_multi_filters.sql','0077_events_calendar_start_day.sql'])await db.exec(fs.readFileSync('src/db/migrations/'+file,'utf8'));
  for(let i=0;i<16;i++)await db.query(`insert into public.course_events(training_provider_id,created_by_profile_id,type,title,description,status,starts_at,ends_at,event_country,event_city,event_language,online_url)values($1,$2,'sector_event',$3,'Multiselect event regression fixture','published','2090-06-10T10:00:00Z','2090-06-10T18:00:00Z',$4,$5,$6,$7)`,[ids.providerEntity,ids.training_provider,'Multi fixture '+i,i%2?'ES':'FR',i%2?'Madrid':'Paris',i%2?'es':'fr',i%2?'https://example.test/event':null]);
  await db.query("update public.course_events set ends_at='2090-06-15T00:00Z' where title like 'Multi fixture %'");
  await db.query("insert into public.course_events(training_provider_id,created_by_profile_id,type,title,description,status,starts_at,ends_at,event_country,event_city,event_language,online_url) values($1,$2,'sector_event','Boundary fixture','Cross-month fair regression example','published','2090-05-30T12:00Z','2090-06-12T12:00Z','ES','Madrid','es','https://example.test/event')",[ids.providerEntity,ids.training_provider]);
  const calls=[];
  function client(actor){return {rpc(name,args){calls.push(name);const keys=['filter_query','filter_mode','filter_country','filter_city','filter_language','filter_location','filter_topic','date_from','date_to','calendar_month','calendar_view','page_number'];return r.as(actor,`select public.${name}(${keys.map((_,i)=>'$'+(i+1)).join(',')}) as result`,keys.map(k=>args[k]??null)).then(x=>({data:x.rows[0].result,error:null}));}};}
  for(const actor of [null,ids.professional,ids.training_provider]) {
   const s=parseEventSelection({...params,q:'Multi fixture'}),x=await getEventDiscovery(client(actor),s);
   assert.equal(x.totalCount,16);assert.equal(x.items.length,12);
   const p2=await getEventDiscovery(client(actor),{...s,page:2});assert.equal(p2.items.length,4);assert.ok(p2.items.every(e=>!x.items.some(i=>i.id===e.id)));
   const narrowed=await getEventDiscovery(client(actor),parseEventSelection({...params,q:'Multi fixture',language:'es'}));assert.equal(narrowed.totalCount,8);
   const city=await getEventDiscovery(client(actor),parseEventSelection({...params,q:'Multi fixture',city:'mAdRiD'}));assert.equal(city.totalCount,8);
   const impossible=await getEventDiscovery(client(actor),parseEventSelection({...params,q:'Multi fixture',country:'FR',language:'es'}));assert.equal(impossible.totalCount,0);
   const calendar=await getEventDiscovery(client(actor),{...s,view:'calendar'});assert.equal(calendar.monthCount,16);assert.equal(calendar.days[0].count,16);assert.equal(calendar.days.length,1);assert.equal(calendar.days[0].events.length,3);
   const may=await getEventDiscovery(client(actor),parseEventSelection({q:'Boundary fixture',view:'calendar',month:'2090-05'}));assert.deepEqual(may.days.map(row=>row.day),['2090-05-30']);
   const june=await getEventDiscovery(client(actor),parseEventSelection({q:'Boundary fixture',view:'calendar',month:'2090-06'}));assert.equal(june.days.length,0);
   const date={from:'2090-06-10',to:'2090-06-10',q:'fixture'};
   const range=await getEventDiscovery(client(actor),parseEventSelection(date));assert.equal(range.totalCount,17);
   const day=await getEventDiscovery(client(actor),parseEventSelection({...date,startsOn:date.from,page:'2'}));assert.equal(day.totalCount,16);assert.equal(day.items.length,4);
   const old=await getEventDiscovery(client(actor),parseEventSelection({q:'Multi fixture',country:'ES'}));assert.equal(old.totalCount,8);
  }
  assert.ok(calls.includes('events_discovery_page')&&calls.includes('events_discovery_multi_page'));
  console.log('PASS checkbox toggles, repeated URL params, clearing, legacy links, validation, multi-country/city/language/type, OR within/AND across, pagination, calendar and RLS');
 } finally {await db.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
