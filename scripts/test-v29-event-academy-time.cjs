/* eslint-disable @typescript-eslint/no-require-imports -- Actual form conversions and disposable PostgreSQL queries. */
const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),ts=require('typescript');
const resolve=Module._resolveFilename;Module._resolveFilename=function(n,...args){return resolve.call(this,n.startsWith('@/')?process.cwd()+'/src/'+n.slice(2):n,...args)};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,f);
const {localFields,toUtc}=require('../src/lib/time/local');
const {localAgenda,utcAgenda}=require('../src/lib/time/agenda');
const {eventValuesToUtc,eventEditValues}=require('../src/lib/events/edit-values');
const {courseFormToUtc,courseFormToLocal}=require('../src/lib/time/schedule-fields');
const {courseSavePayload,courseSaveSchema}=require('../src/lib/academy/course-authoring');
const {emptyCourseDraft}=require('../src/lib/academy/course-form');
const {courseSchedule}=require('../src/lib/academy/detail');
const {getEventDatePresentation}=require('../src/lib/events/presentation');
const zone='Europe/Madrid',west='America/Los_Angeles';
const spring='2027-03-28',fall='2027-10-31';
const stamp=(clock,date=spring)=>date+'T'+clock+':00.000Z';
const dt=(date,time)=>({date,time});
assert.equal(toUtc(spring,'01:30',zone),stamp('00:30'));
assert.throws(()=>toUtc(spring,'02:30',zone),/does not exist/);
assert.equal(toUtc(spring,'03:30',zone),stamp('01:30'));
assert.equal(toUtc(fall,'02:30',zone),stamp('00:30',fall));
assert.equal(toUtc(fall,'02:30',zone,stamp('01:30',fall)),stamp('01:30',fall));
assert.equal(toUtc(fall,'02:15',zone,null,stamp('00:45',fall)),stamp('01:15',fall));
assert.equal(toUtc('2027-05-01','00:30','Asia/Kathmandu'),'2027-04-30T18:45:00.000Z');
assert.deepEqual(localFields(stamp('00:30'),west),dt('2027-03-27','17:30'));
assert.match(courseSchedule(stamp('00:45',fall),stamp('01:15',fall),zone).time,/GMT\+2.*GMT\+1/);
const date='2027-05-01',start='2027-04-30T22:30:00.000Z',end='2027-05-01T01:00:00.000Z';
const agenda=[{title:'Day one',timeRange:'',slots:[{startTime:'00:30',endTime:'01:00',description:'First'},{startTime:'23:45',endTime:'00:15',description:'Overnight'}]}];
const stored=utcAgenda(agenda,date,zone);
assert.equal(stored[0].slots[0].startUtc,start);assert.equal(stored[0].slots[1].endUtc,'2027-05-01T22:15:00.000Z');
const shifted=localAgenda(stored,start,west);assert.equal(shifted[0].slots[0].startTime,'15:30');
assert.deepEqual(utcAgenda(shifted,'2027-04-30',west,start),stored);
assert.deepEqual(localAgenda([{title:'Old',timeRange:'After the break'}],start,west),[{title:'Old',timeRange:'After the break'}]);
const knownLegacy=localAgenda([{title:'Day',timeRange:'09:00 – 10:00'}],stamp('08:00'),zone);
assert.equal(knownLegacy[0].startTime,'11:00');
assert.equal(getEventDatePresentation(start,end,west).label,'30.04.2027');
const {eventCalendarExport,courseCalendarExport}=require('../src/lib/events/calendar-export');
for(const writeCalendar of [eventCalendarExport,courseCalendarExport]){
 const file=writeCalendar({id:crypto.randomUUID(),title:'Calendar',description:'Training event',starts_at:start,ends_at:end,location:'Online',online_url:null},'https://example.test');
 assert.match(file,/DTSTART:20270430T223000Z/);assert.match(file,/DTEND:20270501T010000Z/);
}
const localEvent={startDate:date,startTime:'00:30',endDate:date,endTime:'03:00',agendaDays:JSON.stringify(agenda)};
const wire=eventValuesToUtc(localEvent,zone);
assert.equal(wire.startDate,'2027-04-30');assert.equal(wire.startTime,'22:30');
const item={starts_at:start,ends_at:end,topics:[],welding_processes:[],agenda_days:stored};
const edit=eventEditValues(item,west);assert.equal(edit.startDate,'2027-04-30');assert.deepEqual(eventValuesToUtc(edit,west,item).agendaDays,wire.agendaDays);
const form={...emptyCourseDraft('School','webinar'),startDate:date,startTime:'00:30',endTime:'03:00'};
const webinar=courseFormToUtc(form,'webinar',zone);
assert.equal(webinar.startDate,'2027-04-30');assert.equal(webinar.endDate,'2027-05-01');
const payload=courseSavePayload(courseSaveSchema.parse({id:crypto.randomUUID(),updatedAt:null,type:'webinar',status:'draft',timeBasis:'utc',form:webinar,chapters:[]}));
assert.equal(payload.metadata.starts_at,start);assert.equal(payload.metadata.ends_at,end);
const reread=courseFormToLocal(webinar,'webinar',west,{startsAt:start,endsAt:end});assert.equal(reread.startTime,'15:30');assert.equal(reread.endTime,'18:00');
assert.throws(()=>courseFormToUtc({...form,startDate:spring,startTime:'02:10'},'webinar',zone),/does not exist/);
console.log('PASS day/month rollover, non-hour offset, spring gap, autumn fold, old agendas, overnight and cross-zone edit');
(async()=>{
 const r=await require('./test-support/events-db.cjs').createEventsDb();
 try{
   await require('./test-support/event-covers-db.cjs').addOrganisationEventSchema(r);
   for(const name of ['0076_academy_multi_filters','0082_event_academy_time_zones'])await r.db.exec(fs.readFileSync('src/db/migrations/'+name+'.sql','utf8'));
   const q=async(sql,params=[]) => (await r.db.query(sql,params)).rows;
   const school=(await q('select id from training_providers where owner_profile_id=$1',[r.ids.training_provider]))[0].id;
   // Discovery hides past events, so the SQL fixtures are intentionally near the end of the supported date range.
   const future=value=>value.replaceAll('2027','2099');
   const futureAgenda=JSON.parse(future(JSON.stringify(stored)));
   const ids={};for(const type of ['sector_event','in_person_course','webinar']){
     ids[type]=crypto.randomUUID();
     await q('insert into course_events(id,training_provider_id,type,status,title,description,starts_at,ends_at,agenda_days,created_by_profile_id) values($1,$2,$3,\'published\',\'Timezone fixture\',\'Schedule validation for welding professionals.\',$4,$5,$6,$7)',[ids[type],school,type,future(start),future(end),JSON.stringify(type==='webinar'?[]:futureAgenda),r.ids.training_provider]);
   }
   const storedRow=(await q("select to_char(starts_at at time zone 'UTC','YYYY-MM-DD HH24:MI') as instant,agenda_days from course_events where id=$1",[ids.sector_event]))[0];
   assert.equal(storedRow.instant,'2099-04-30 22:30');assert.equal(storedRow.agenda_days[0].slots[0].startUtc,future(start));
   for(const [tz,day,month] of [[zone,date,'2027-05-01'],[west,'2027-04-30','2027-04-01']]){
     const args=[tz,future(day),future(month)];
     const result=(await q('select events_local_page(viewer_zone=>$1,date_from=>$2,date_to=>$2,calendar_month=>$3,calendar_view=>true,start_only=>true,filter_query=>\'Timezone fixture\') as x',args))[0].x;
     assert.equal(result.days.length,1);assert.equal(result.days[0].day,future(day));assert.equal(result.days[0].events[0].id,ids.sector_event);
     const courses=(await q("select academy_local_page($1,1,$2,true) as x",[JSON.stringify({query:'Timezone fixture',dateFrom:future(day),dateTo:future(day)}),tz]))[0].x;assert.equal(courses.totalCount,2);
   }
   const excluded=(await q("select events_local_page(viewer_zone=>$1,date_from=>$2,date_to=>$2,start_only=>true,filter_query=>'Timezone fixture') as x",[west,future(date)]))[0].x;assert.equal(excluded.totalCount,0);
   // The inclusive local day has 23 hours in March and 25 in October.
   for(const [month,expectedHours] of [[2,23],[9,25]]){
     const day=new Date(Date.UTC(2099,month+1,0));day.setUTCDate(day.getUTCDate()-day.getUTCDay());
     const dateLabel=day.toISOString().slice(0,10);day.setUTCDate(day.getUTCDate()+1);
     const low=Date.parse(toUtc(dateLabel,'00:00',zone)),high=Date.parse(toUtc(day.toISOString().slice(0,10),'00:00',zone));
     assert.equal((high-low)/3600000,expectedHours);
     const title='DST boundary '+expectedHours;
     for(const type of ['sector_event','webinar'])for(const [a,b] of [[low-60000,low],[low,low+60000],[high-60000,high],[high,high+60000]]){
       await q("insert into course_events(id,training_provider_id,type,status,title,description,starts_at,ends_at,created_by_profile_id) values($1,$2,$3,'published',$4,'Scheduled test of local day boundaries.',$5,$6,$7)",
         [crypto.randomUUID(),school,type,title,new Date(a).toISOString(),new Date(b).toISOString(),r.ids.training_provider]);
     }
     const events=(await q("select events_local_page(viewer_zone=>$1,date_from=>$2,date_to=>$2,filter_query=>$3) as x",[zone,dateLabel,title]))[0].x;
     const courses=(await q("select academy_local_page($1,1,$2,true) as x",[JSON.stringify({query:title,dateFrom:dateLabel,dateTo:dateLabel}),zone]))[0].x;
     assert.equal(events.totalCount,2);assert.equal(courses.totalCount,2);
   }
   const invalid=structuredClone(stored);invalid[0].slots[0].startUtc=stamp('03:00');
   await assert.rejects(q('update course_events set agenda_days=$2 where id=$1',[ids.sector_event,JSON.stringify(invalid)]));
   console.log('PASS migration, UTC database values, calendar, day list and Academy date filters in two zones');
 }finally{await r.idle();await r.db.close();}
})().catch(err=>{console.error(err.message);process.exitCode=1;});
