/* eslint-disable @typescript-eslint/no-require-imports -- Disposable actual SQL/RLS validation. */
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb(),{db,ids}=r;try{
 for(const file of ['0023_academy_management_access.sql','0025_event_audience_expectations.sql','0026_event_agenda_speakers.sql','0027_event_address.sql','0044_event_agenda_details_v23.sql','0059_academy_course_program.sql'])await db.exec(fs.readFileSync('src/db/migrations/'+file,'utf8'));
 const agenda=[{title:'Day 1',timeRange:'09:00–17:00',startTime:'09:00',endTime:'17:00',description:'Hands-on practice'}],speakers=[{name:'Local instructor',role:'Welding instructor'}];
 const changed=await r.as(ids.training_provider,"update course_events set expectations=array['Materials included'],agenda_days=$2,speakers=$3,event_address='Training street 10' where id=$1 returning id",[ids.draftCourse,JSON.stringify(agenda),JSON.stringify(speakers)]);assert.equal(changed.rows.length,1);
 assert.equal((await r.as(ids.company,"update course_events set event_address='Foreign edit' where id=$1 returning id",[ids.draftCourse])).rows.length,0);
 assert.equal((await r.as(null,'select id from course_events where id=$1',[ids.draftCourse])).rows.length,0);
 for(const q of ["update course_events set agenda_days='[{\"title\":\"Bad\",\"timeRange\":\"\",\"startTime\":\"99:99\"}]' where id=$1","update course_events set event_address='   ' where id=$1","update course_events set speakers='[{\"name\":\"\",\"role\":\"Instructor\"}]' where id=$1"]){await assert.rejects(r.as(ids.training_provider,q,[ids.draftCourse]));}
 await assert.rejects(r.as(ids.training_provider,"update course_events set event_address='Online street' where id=$1",[ids.course]));
 await r.as(ids.training_provider,"update course_events set status='published' where id=$1",[ids.draftCourse]);
 const visible=(await r.as(null,'select expectations,agenda_days,speakers,event_address from course_events where id=$1',[ids.draftCourse])).rows[0];assert.deepEqual(visible.agenda_days,agenda);assert.deepEqual(visible.speakers,speakers);assert.equal(visible.event_address,'Training street 10');
 console.log('PASS A06 structured course programme, inclusions, instructors/address, owner-only writes, draft privacy, published read, invalid times/names/addresses and online-address rejection');
}finally{await r.idle();await db.close()}})().catch(error=>{console.error(error);process.exitCode=1});
