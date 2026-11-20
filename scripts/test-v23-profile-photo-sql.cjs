/* eslint-disable @typescript-eslint/no-require-imports -- Runs only against disposable PostgreSQL with real ownership policies. */
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb();
 try{
  await r.db.exec(fs.readFileSync('src/db/migrations/0037_profile_photo_v23.sql','utf8'));
  for(const role of ['professional','company','training_provider']){
   const actor=r.ids[role],url='https://local.example/storage/v1/object/public/avatars/'+actor+'/review.webp';
   const before=(await r.as(actor,'select display_name,bio,cover_url from profiles where id=$1',[actor])).rows[0];
   await r.as(actor,'select public.save_profile_photo_v23($1)',[url]);
   const after=(await r.as(actor,'select display_name,bio,cover_url,avatar_url from profiles where id=$1',[actor])).rows[0];
   assert.equal(after.avatar_url,url);for(const key of ['display_name','bio','cover_url'])assert.equal(after[key],before[key]);
   if(role!=='professional')assert.equal((await r.as(actor,'select logo_url from '+(role==='company'?'companies':'training_providers')+' where owner_profile_id=$1',[actor])).rows[0].logo_url,url);
   await assert.rejects(()=>r.as(actor,'select public.save_profile_photo_v23($1)',['https://local.example/storage/v1/object/public/avatars/'+r.ids.other+'/foreign.webp']));
  }
  const url='https://local.example/storage/v1/object/public/avatars/'+r.ids.professional+'/review.webp';
  for(const actor of [null,r.ids.inactive])await assert.rejects(()=>r.as(actor,'select public.save_profile_photo_v23($1)',[url]));
  await r.db.exec("reset role; create function public.review_reject_photo() returns trigger language plpgsql as $$ begin if new.avatar_url like '%/blocked.webp' then raise exception 'Controlled rejection'; end if; return new; end; $$; create trigger review_reject_photo before update on profiles for each row execute function public.review_reject_photo()");
  const company=r.ids.company,oldUrl='https://local.example/storage/v1/object/public/avatars/'+company+'/review.webp';
  await assert.rejects(()=>r.as(company,'select public.save_profile_photo_v23($1)',[oldUrl.replace('review.webp','blocked.webp')]));
  assert.equal((await r.as(company,'select avatar_url from profiles where id=$1',[company])).rows[0].avatar_url,oldUrl);
  assert.equal((await r.as(company,'select logo_url from companies where owner_profile_id=$1',[company])).rows[0].logo_url,oldUrl);
  console.log('PASS atomic photo identity for three roles, unchanged unrelated fields, owned URLs, guest and inactive guards.');
 }finally{await r.idle();await r.db.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
