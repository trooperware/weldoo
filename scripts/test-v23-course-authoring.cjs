/* eslint-disable @typescript-eslint/no-require-imports -- SQL/RLS transaction regression. */
const assert=require('node:assert/strict'),crypto=require('node:crypto');
(async()=>{const r=await require('./test-support/events-db.cjs').createEventsDb(),{db,ids}=r;try{
 await require('./test-support/event-covers-db.cjs').addOrganisationEventSchema(r);
 const company=(await r.as(ids.company,'select id from companies where owner_profile_id=$1',[ids.company])).rows[0].id,provider=(await r.as(ids.training_provider,'select id from training_providers where owner_profile_id=$1',[ids.training_provider])).rows[0].id;
 const metadata={type:'online_course',status:'draft',title:'Untitled course',description:'',level:'basic',course_roles:[],expectations:[],agenda_days:[],speakers:[]};
 const save=(actor,id,m,material=[],stamp=null)=>r.as(actor,'select save_academy_course($1,$2,$3,$4,$5) as result',[id,JSON.stringify(m),JSON.stringify(material),JSON.stringify({form:{title:m.title}}),stamp]);
 for(const [actor,org] of [[ids.company,{company_id:company}],[ids.training_provider,{training_provider_id:provider}]]){
 const id=crypto.randomUUID(),m={...metadata,...org};let result=(await save(actor,id,m)).rows[0].result;
 assert.equal((await r.as(null,'select id from course_events where id=$1',[id])).rows.length,0);assert.equal((await r.as(ids.professional,'select course_id from course_authoring_drafts where course_id=$1',[id])).rows.length,0);
 await assert.rejects(save(actor,id,{...m,status:'published',description:'Complete course'}, {},result.updatedAt));assert.equal((await r.as(actor,'select status from course_events where id=$1',[id])).rows[0].status,'draft');
 result=(await save(actor,id,{...m,status:'published',description:'Complete course'},[],result.updatedAt)).rows[0].result;assert.equal((await r.as(null,'select id from course_events where id=$1',[id])).rows.length,1);
 await assert.rejects(save(actor,id,m,[],null));await assert.rejects(save(ids.professional,id,m,[],result.updatedAt));await assert.rejects(r.as(actor,'update course_events set created_by_profile_id=$2 where id=$1',[id,ids.professional]));
 await assert.rejects(r.as(ids.professional,'select set_course_visibility($1,true)',[id]));
 await r.as(actor,'select set_course_visibility($1,true)',[id]);assert.equal((await r.as(null,'select id from course_events where id=$1',[id])).rows.length,0);
 let hidden=(await r.as(actor,'select updated_at::text from course_events where id=$1',[id])).rows[0];
 await save(actor,id,m,[],hidden.updated_at);
 await r.as(actor,'select set_course_visibility($1,false)',[id]);assert.equal((await r.as(actor,'select status from course_events where id=$1',[id])).rows[0].status,'draft');
 await r.as(actor,'delete from course_events where id=$1',[id]);assert.equal((await r.as(actor,'select course_id from course_authoring_drafts where course_id=$1',[id])).rows.length,0);assert.equal((await r.as(actor,'select course_id from course_curricula where course_id=$1',[id])).rows.length,0);

 }
 await assert.rejects(save(ids.company,crypto.randomUUID(),{...metadata,training_provider_id:provider}));await assert.rejects(save(ids.company,crypto.randomUUID(),{...metadata,type:'sector_event',company_id:company}));
 const days=[{title:'Day one',timeRange:'09:00 – 10:00',slots:[{startTime:'09:00',endTime:'10:00',description:'Workshop'},{startTime:'12:00',endTime:'13:00',description:'Review'}]}];
 const physical={...metadata,type:'in_person_course',training_provider_id:provider,agenda_days:days};
 const courseId=crypto.randomUUID(),draft=(await save(ids.training_provider,courseId,physical)).rows[0].result;
 assert.deepEqual((await r.as(ids.training_provider,'select agenda_days from course_events where id=$1',[courseId])).rows[0].agenda_days,days);
 await save(ids.training_provider,courseId,{...physical,status:'published',description:'Published course'},[],draft.updatedAt);
 assert.deepEqual((await r.as(ids.professional,'select agenda_days from course_events where id=$1',[courseId])).rows[0].agenda_days,days);
 const webinarId=crypto.randomUUID(),webinar={...metadata,type:'webinar',training_provider_id:provider,speakers:[{name:'Legacy speaker',role:'Instructor'}],agenda_days:[{title:'Legacy programme',timeRange:'10:00–11:00'}]};
 const created=(await save(ids.training_provider,webinarId,webinar)).rows[0].result;
 await save(ids.training_provider,webinarId,{...webinar,speakers:[],agenda_days:[],course_instructor:'Updated instructor'},[],created.updatedAt);
 const retained=(await r.as(ids.training_provider,'select speakers,agenda_days,course_instructor from course_events where id=$1',[webinarId])).rows[0];assert.equal(retained.speakers[0].name,'Legacy speaker');assert.equal(retained.agenda_days[0].title,'Legacy programme');assert.equal(retained.course_instructor,'Updated instructor');
 console.log('PASS A25 Company/School creation, private drafts, atomic rollback, publication, concurrent updates, ownership, event isolation, hidden state preservation and deletion cascade');
}finally{await r.idle();await db.close()}})().catch(e=>{console.error(e);process.exitCode=1});
