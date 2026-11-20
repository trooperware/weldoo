/* eslint-disable @typescript-eslint/no-require-imports -- Real experience migration, disposable database only. */
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb();try{
 await r.db.exec(fs.readFileSync('src/db/migrations/0040_profile_experience_v23.sql','utf8'));
 const actor=r.ids.professional,entry={role:'Engineer',company:'Own entered company',period:'2020 – Present',description:'Line 1\nLine 2'};
 const before=(await r.as(actor,'select * from professional_profiles where profile_id=$1',[actor])).rows[0];
 const rows=[entry,{...entry,role:'Second role'}];await r.as(actor,'select public.save_profile_experience_v23($1)',[JSON.stringify(rows)]);
 let saved=(await r.as(actor,'select * from professional_profiles where profile_id=$1',[actor])).rows[0];assert.deepEqual(saved.experience_entries,rows);
 for(const key of Object.keys(before).filter(key=>!['experience_entries','updated_at'].includes(key)))assert.deepEqual(saved[key],before[key]);
 for(const body of [[{...entry,description:'x'.repeat(4001)}],[{...entry,role:null}],[{...entry,other:'bad'}],Array(51).fill(entry),null,{}])await assert.rejects(()=>r.as(actor,'select public.save_profile_experience_v23($1)',[JSON.stringify(body)]));
 saved=(await r.as(actor,'select experience_entries from professional_profiles where profile_id=$1',[actor])).rows[0];assert.deepEqual(saved.experience_entries,rows);
 await assert.rejects(()=>r.as(actor,'update professional_profiles set experience_entries=$1 where profile_id=$2',[JSON.stringify([{role:123}]),actor]));
 for(const id of [null,r.ids.inactive,r.ids.company,r.ids.training_provider])await assert.rejects(()=>r.as(id,'select public.save_profile_experience_v23($1)',[JSON.stringify(rows)]));
 await r.as(actor,"select public.save_profile_experience_v23('[]'::jsonb)");assert.deepEqual((await r.as(actor,'select experience_entries from professional_profiles where profile_id=$1',[actor])).rows[0].experience_entries,[]);
 console.log('PASS ordered history, multiline values, unrelated fields unchanged, strict SQL validation including direct writes, role/owner restrictions and remove-all.');
}finally{await r.idle();await r.db.close()}})().catch(e=>{console.error(e);process.exitCode=1});
