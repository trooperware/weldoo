/* eslint-disable @typescript-eslint/no-require-imports -- Actual SQL progress validation. */
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb(),{db,ids}=r;try{
 await db.exec('create role service_role bypassrls; alter table course_events add column cover_path text');
 for(const file of ['0023_academy_management_access.sql','0056_academy_catalog_metrics.sql','0060_academy_curriculum.sql','0061_academy_learning_progress.sql'])await db.exec(fs.readFileSync('src/db/migrations/'+file,'utf8'));
 const chapters=[{id:'intro',title:'Intro',lessons:[{id:'read',title:'Read',blocks:[{type:'text',text:'Read me'}]},{id:'quiz',title:'Quiz',blocks:[{type:'quiz',questions:[{q:'Question?',opts:['A','B'],correct:1}]}]}]}];
 await r.as(ids.training_provider,'insert into course_curricula(course_id,chapters) values($1,$2)',[ids.course,JSON.stringify(chapters)]);
 const mark=(id,lesson,complete,answers={})=>r.as(id,'select set_course_lesson_progress($1,$2,$3,$4) as progress',[ids.course,lesson,complete,JSON.stringify(answers)]);
 await assert.rejects(mark(null,'read',true));
 assert.deepEqual((await mark(ids.professional,'read',true)).rows[0].progress,['read']);
 assert.deepEqual((await mark(ids.professional,'read',true)).rows[0].progress,['read']);
 assert.equal((await r.as(ids.professional,'select * from course_enrollments where course_id=$1',[ids.course])).rows.length,1);
 assert.equal((await r.as(ids.company,'select * from course_lesson_progress where course_id=$1',[ids.course])).rows.length,0);
 await assert.rejects(r.as(ids.professional,"insert into course_lesson_progress(course_id,profile_id,lesson_id) values($1,$2,'forged')",[ids.course,ids.professional]));
 await assert.rejects(mark(ids.professional,'unknown',true));await assert.rejects(mark(ids.professional,'quiz',true));await assert.rejects(mark(ids.professional,'quiz',true,{'0':[0]}));
 assert.deepEqual((await mark(ids.professional,'quiz',true,{'0':[1]})).rows[0].progress,['quiz','read']);
 assert.deepEqual((await mark(ids.professional,'read',false)).rows[0].progress,['quiz']);
 await r.as(ids.training_provider,"update course_events set status='draft' where id=$1",[ids.course]);await assert.rejects(mark(ids.professional,'read',true));
 console.log('PASS A13 private progress, idempotent completion/enrolment, unmark, unknown lessons, direct-write rejection, server-graded quiz and unpublished rejection');
}finally{await r.idle();await db.close()}})().catch(e=>{console.error(e);process.exitCode=1});
