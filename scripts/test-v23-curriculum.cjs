/* eslint-disable @typescript-eslint/no-require-imports -- SQL/RLS regression fixture. */
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb(),{db,ids}=r;try{
 await db.exec('create role service_role bypassrls');
 for(const file of ['0023_academy_management_access.sql','0060_academy_curriculum.sql'])await db.exec(fs.readFileSync('src/db/migrations/'+file,'utf8'));
 const chapters=[{id:'intro',title:'Introduction',lessons:[{id:'overview',title:'Overview',type:'reading',blocks:[]}]}];
 await r.as(ids.training_provider,'insert into course_curricula(course_id,chapters) values($1,$2)',[ids.course,JSON.stringify(chapters)]);
 assert.deepEqual((await r.as(null,'select chapters from course_curricula where course_id=$1',[ids.course])).rows[0].chapters,chapters);
 assert.equal((await r.as(ids.company,"update course_curricula set chapters='[]' where course_id=$1 returning course_id",[ids.course])).rows.length,0);
 await r.as(ids.training_provider,"update course_events set status='draft' where id=$1",[ids.course]);
 assert.equal((await r.as(null,'select * from course_curricula where course_id=$1',[ids.course])).rows.length,0);
 assert.equal((await r.as(ids.training_provider,'select * from course_curricula where course_id=$1',[ids.course])).rows.length,1);
 await assert.rejects(r.as(ids.training_provider,"update course_curricula set chapters='{}' where course_id=$1",[ids.course]));
 console.log('PASS A10 persisted curriculum, published read, private drafts, owner-only changes and bounded array structure');
}finally{await r.idle();await db.close()}})().catch(e=>{console.error(e);process.exitCode=1});
