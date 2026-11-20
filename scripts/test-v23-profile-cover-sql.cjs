/* eslint-disable @typescript-eslint/no-require-imports -- Disposable PostgreSQL with real ownership policies. */
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb();
 try{
  await r.db.exec(fs.readFileSync('src/db/migrations/0038_profile_cover_v23.sql','utf8'));
  for(const role of ['professional','company','training_provider']){
   const actor=r.ids[role],url='https://local.example/storage/v1/object/public/covers/'+actor+'/review.webp';
   const before=(await r.as(actor,'select display_name,bio,avatar_url from profiles where id=$1',[actor])).rows[0];
   await r.as(actor,'select public.save_profile_cover_v23($1,23.5,78)',[url]);
   const profile=(await r.as(actor,'select display_name,bio,avatar_url,cover_url,cover_position_x,cover_position_y from profiles where id=$1',[actor])).rows[0];
   assert.equal(profile.cover_url,url);assert.equal(profile.cover_position_x,23.5);assert.equal(profile.cover_position_y,78);for(const key of ['display_name','bio','avatar_url'])assert.equal(profile[key],before[key]);
   if(role!=='professional'){const entity=(await r.as(actor,'select cover_url,cover_position_x,cover_position_y from '+(role==='company'?'companies':'training_providers')+' where owner_profile_id=$1',[actor])).rows[0];assert.equal(entity.cover_url,url);assert.equal(entity.cover_position_x,23.5);assert.equal(entity.cover_position_y,78)}
   await assert.rejects(()=>r.as(actor,'select public.save_profile_cover_v23($1,50,50)',['https://local.example/storage/v1/object/public/covers/'+r.ids.other+'/foreign.webp']));
   await assert.rejects(()=>r.as(actor,'select public.save_profile_cover_v23($1,101,50)',[url]));
   await r.as(actor,'select public.save_profile_cover_v23(null,10,20)');
   const removed=(await r.as(actor,'select cover_url,cover_position_x,cover_position_y from profiles where id=$1',[actor])).rows[0];assert.deepEqual(removed,{cover_url:null,cover_position_x:50,cover_position_y:50});
  }
  for(const actor of [null,r.ids.inactive])await assert.rejects(()=>r.as(actor,'select public.save_profile_cover_v23(null,50,50)'));
  await r.db.exec("reset role; create function public.review_reject_cover() returns trigger language plpgsql as $$ begin if new.cover_url like '%/blocked.webp' then raise exception 'Controlled rejection'; end if; return new; end; $$; create trigger review_reject_cover before update on profiles for each row execute function public.review_reject_cover()");
  const company=r.ids.company;
  await assert.rejects(()=>r.as(company,'select public.save_profile_cover_v23($1,20,30)',['https://local.example/storage/v1/object/public/covers/'+company+'/blocked.webp']));
  assert.equal((await r.as(company,'select cover_url from companies where owner_profile_id=$1',[company])).rows[0].cover_url,null);
  console.log('PASS upload/reposition/remove for three roles, unchanged unrelated fields, owned URL and range guards, inactive/guest restrictions and atomic rollback.');
 }finally{await r.idle();await r.db.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
