/* eslint-disable @typescript-eslint/no-require-imports -- Isolated PostgreSQL review permissions. */
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb(),{db,ids}=r;try{
 for(const name of ['0009_jobs_structured_fields.sql','0029_jobs_discovery.sql','0030_jobs_management_access.sql','0032_jobs_technical_requirements.sql','0033_jobs_salary_period.sql','0048_jobs_salary_multiple_bands.sql','0050_jobs_v23_form.sql','0051_jobs_school_ownership.sql','0054_job_applicant_reviews.sql','0055_job_applicant_review_updates.sql']){const source=fs.readFileSync('src/db/migrations/'+name,'utf8');if(name.startsWith('0050')){const start=source.indexOf('begin;');await db.exec(source.slice(0,start));await db.exec(source.slice(start));}else await db.exec(source);}
 const sql=async(q,args=[])=>{await r.idle();await db.exec('reset role');return db.query(q,args)};
 const page=async(actor,job,stage='applied',n=1)=>(await r.as(actor,'select public.job_applicants_page($1,$2,$3) result',[job,stage,n])).rows[0].result;
 const initial=await page(ids.company,ids.job);assert.equal(initial.total,2);assert.deepEqual(initial.counts,{applied:1,reviewed:1,selected:0,discarded:0});
 for(const actor of [null,ids.professional,ids.training_provider,ids.other])await assert.rejects(page(actor,ids.job));
 const application=(await sql('select id from job_applications where job_id=$1 and applicant_profile_id=$2',[ids.job,ids.professional])).rows[0].id;
 await r.as(ids.company,"insert into job_applicant_reviews(application_id,stage,private_note)values($1,'selected','Private employer note')",[application]);
 assert.equal((await page(ids.company,ids.job,'selected')).items[0].private_note,'Private employer note');
 for(const actor of [ids.professional,ids.training_provider,ids.other])assert.equal((await r.as(actor,'select * from job_applicant_reviews where application_id=$1',[application])).rows.length,0);
 await assert.rejects(r.as(ids.professional,"update job_applicant_reviews set stage='reviewed' where application_id=$1 returning *",[application]).then(result=>{if(!result.rows.length)throw Error('RLS blocked');}));
 for(let n=1;n<=23;n++){const id='77000000-0000-4000-8000-'+String(n).padStart(12,'0');await sql('insert into auth.users(id)values($1)',[id]);await sql("insert into profiles(id,profile_type,status,display_name,onboarding_completed)values($1,'professional','active',$2,true)",[id,'Candidate '+n]);await sql('insert into job_applications(job_id,applicant_profile_id)values($1,$2)',[ids.job,id]);}
 const first=await page(ids.company,ids.job),second=await page(ids.company,ids.job,'applied',2);assert.equal(first.total,25);assert.equal(first.items.length,20);assert.equal(first.hasMore,true);assert.equal(second.items.length,4);assert.equal(new Set([...first.items,...second.items].map(item=>item.id)).size,24);assert.equal(second.hasMore,false);
 await assert.rejects(page(ids.company,ids.job,'unsupported'));
 const before=(await page(ids.company,ids.job,'selected')).items[0];
 const update=async(actor,timestamp,stage,note=null)=>(await r.as(actor,'select public.update_job_applicant_review($1,$2,$3,$4) result',[application,timestamp,stage,note])).rows[0].result;
 const moved=await update(ids.company,before.review_updated_at,'discarded');assert.equal(moved.stage,'discarded');assert.equal(moved.private_note,'Private employer note');
 await assert.rejects(update(ids.company,before.review_updated_at,'selected'));
 await assert.rejects(update(ids.professional,moved.updated_at,'selected'));
 const restored=await update(ids.company,moved.updated_at,'applied');assert.equal(restored.stage,'applied');
 assert.equal((await sql('select status from job_applications where id=$1',[application])).rows[0].status,'viewed');
 const noted=await update(ids.company,restored.updated_at,null,'Updated private note');assert.equal(noted.stage,'applied');assert.equal(noted.private_note,'Updated private note');
 await assert.rejects(update(ids.company,noted.updated_at,null,'x'.repeat(5001)));
 const cleared=await update(ids.company,noted.updated_at,null,'');assert.equal(cleared.private_note,'');assert.equal(cleared.stage,'applied');
 console.log('PASS C03 note-only updates, clearing, length limits and stage preservation');
 console.log('PASS C02 owner-only stage updates, stale write conflicts, note preservation and unchanged applicant submission');
 console.log('PASS C01 actual SQL: four stages/counts, legacy mapping, stable paging, owner-only access, notes hidden from applicants and foreign organisations');
}finally{await r.idle();await db.close()}})().catch(error=>{console.error(error);process.exitCode=1});
