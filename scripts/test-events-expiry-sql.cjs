/* eslint-disable @typescript-eslint/no-require-imports */
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const r=await require('./test-support/events-db.cjs').createEventsDb(),{db,ids}=r;
 try {
  await db.exec(fs.readFileSync('src/db/migrations/0074_events_hide_past.sql','utf8'));
  for(const [name,start,end,city] of [['old',-2,-1,'PastOnly'],['ongoing',-1,1,'CurrentOnly'],['future',24,48,'FutureOnly'],['undated',null,null,'UndatedOnly'],['start only',-24,null,'PastOnly'],['boundary',-1,0,'PastOnly']]) {
   await db.query(`insert into public.course_events(training_provider_id,created_by_profile_id,type,title,description,status,starts_at,ends_at,event_country,event_city) values($1,$2,'sector_event',$3,'Event expiry regression fixture','published',case when $4::int is null then null else now()+$4*interval '1 hour' end,case when $5::int is null then null else now()+$5*interval '1 hour' end,'ES',$6)`,[ids.providerEntity,ids.training_provider,'Expiry fixture '+name,start,end,city]);
  }
  for(const actor of [null,ids.professional,ids.training_provider]) {
   const {rows}=await r.as(actor,"select public.events_discovery_page(filter_query=>'Expiry fixture',calendar_view=>true,calendar_month=>current_date) as result");
   const x=rows[0].result;assert.equal(x.totalCount,3);assert.deepEqual(x.items.map(i=>i.title).sort(),['Expiry fixture future','Expiry fixture ongoing','Expiry fixture undated']);assert.ok(!x.cities.includes('PastOnly'));assert.ok(x.days.every(d=>d.events.every(e=>['Expiry fixture ongoing','Expiry fixture future'].includes(e.title))));
   const page=await r.as(actor,"select public.events_discovery_page(filter_query=>'Expiry fixture',page_number=>2) as result");assert.equal(page.rows[0].result.items.length,0);assert.equal(page.rows[0].result.totalCount,3);
  }
  console.log('PASS expiry boundary, ongoing, future, undated, pagination, calendar, facets and anon/member/owner reads');
 } finally {await db.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
