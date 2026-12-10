/* eslint-disable @typescript-eslint/no-require-imports -- Isolated database verification. */
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb(),{db,ids}=r;try{
await db.exec('create role service_role;alter table course_events add column cover_path text;');
await db.exec(fs.readFileSync('src/db/migrations/0034_academy_discovery.sql','utf8'));
await db.exec(fs.readFileSync('src/db/migrations/0057_academy_v23_discovery.sql','utf8'));
await db.exec(fs.readFileSync('src/db/migrations/0076_academy_multi_filters.sql','utf8'));
await db.exec(fs.readFileSync('src/db/migrations/0056_academy_catalog_metrics.sql','utf8'));
await db.exec(fs.readFileSync('src/db/migrations/0058_course_registration_totals.sql','utf8'));
await db.query('insert into course_registration_totals(course_id,registered_count)values($1,17)',[ids.course]);
await db.query('insert into course_enrollments(course_id,profile_id)values($1,$2)',[ids.course,ids.professional]);
await db.query('insert into course_catalog_ratings(course_id,rating)values($1,4.5)',[ids.course]);
for(const actor of [null,ids.professional,ids.company,ids.training_provider]){
const rows=(await r.as(actor,'select academy_catalog_metadata($1) as data',[[ids.course,ids.draftCourse,ids.event]])).rows[0].data;
assert.equal(rows.length,1);assert.equal(rows[0].id,ids.course);assert.equal(rows[0].rating,4.5);assert.equal(rows[0].registered_count,17);assert.equal(rows[0].enrolled_count,1);assert.equal('profile_id' in rows[0],false);
}
assert.equal((await r.as(ids.professional,'select * from course_enrollments')).rows.length,1);
assert.equal((await r.as(ids.company,'select * from course_enrollments')).rows.length,0);
await assert.rejects(r.as(ids.professional,'update course_registration_totals set registered_count=99 where course_id=$1',[ids.course]));
await assert.rejects(r.as(ids.professional,'insert into course_catalog_ratings(course_id,rating)values($1,5)',[ids.draftCourse]));
await assert.rejects(r.as(ids.professional,'insert into course_enrollments(course_id,profile_id)values($1,$2)',[ids.draftCourse,ids.professional]));
assert.deepEqual((await r.as(null,'select academy_catalog_metadata($1) as data',[Array(101).fill(ids.course)])).rows[0].data,[]);
const list=async(filters)=>(await r.as(null,'select academy_discovery_v23_page($1::jsonb,1) data',[JSON.stringify(filters)])).rows[0].data;
assert.equal((await list({query:'temporary training description'})).totalCount,0);assert.equal((await list({query:'TIG'})).totalCount,1);
await r.idle();await db.exec('reset role');await db.query("update course_events set status='published',course_language='es',course_roles=array['welder'],level='basic' where id=$1",[ids.draftCourse]);
assert.equal((await list({type:'in_person_course',language:'es',role:'welder',level:'basic',dateFrom:'2026-11-15',dateTo:'2026-11-15'})).totalCount,1);
assert.equal((await list({type:'in_person_course',language:'fr'})).totalCount,0);
const types=['online_course','in_person_course'];
assert.equal((await list({type:types})).totalCount,2);
assert.equal((await list({type:types.slice(1)})).totalCount,1);
assert.equal((await list({type:types,level:['advanced','basic'],language:['fr','es'],role:['welder','sales_person']})).totalCount,1);
await assert.rejects(list({type:['online_course','unknown']}));
console.log('PASS A02 title-only search, legacy workshops under In person, combined type/level/role/language/dates');
console.log('PASS A01 public metadata only for published courses; real aggregate count, private enrolment identity, trusted ratings, bounded query');
}finally{await r.idle();await db.close()}})().catch(error=>{console.error(error);process.exitCode=1});
