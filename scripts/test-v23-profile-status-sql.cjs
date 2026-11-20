/* eslint-disable @typescript-eslint/no-require-imports -- Real migration in disposable PostgreSQL. */
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb();try{
 await r.db.exec(fs.readFileSync('src/db/migrations/0039_profile_status_v23.sql','utf8'));
 for(const role of ['professional','company','training_provider']){
  const actor=r.ids[role],table=role==='professional'?'professional_profiles':role==='company'?'companies':'training_providers',key=role==='professional'?'profile_id':'owner_profile_id';
  for(const status of (role==='professional'?['open_to_work','hiring','none']:['hiring','none'])){await r.as(actor,'select public.save_profile_status_v23($1)',[status]);assert.equal((await r.as(actor,`select current_status from ${table} where ${key}=$1`,[actor])).rows[0].current_status,status)}
  if(role!=='professional')await assert.rejects(()=>r.as(actor,"select public.save_profile_status_v23('open_to_work')"));
  for(const status of ['invalid',null])await assert.rejects(()=>r.as(actor,'select public.save_profile_status_v23($1)',[status]));
 }
 for(const actor of [null,r.ids.inactive])await assert.rejects(()=>r.as(actor,"select public.save_profile_status_v23('hiring')"));
 const before=(await r.as(r.ids.professional,'select availability from professional_profiles where profile_id=$1',[r.ids.professional])).rows[0];
 await r.as(r.ids.professional,"select public.save_profile_status_v23('hiring')");assert.deepEqual((await r.as(r.ids.professional,'select availability from professional_profiles where profile_id=$1',[r.ids.professional])).rows[0],before);
 console.log('PASS three owned status transitions, organisation restrictions, null/invalid/guest/inactive rejection and unchanged availability.');
}finally{await r.idle();await r.db.close()}})().catch(e=>{console.error(e);process.exitCode=1});
