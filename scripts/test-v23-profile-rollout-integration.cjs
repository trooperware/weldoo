/* eslint-disable @typescript-eslint/no-require-imports -- All new profile migrations coexist on one disposable PostgreSQL database. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename;
Module._resolveFilename=function(name,...args){return resolve.call(this,name.startsWith('@/')?root+'/src/'+name.slice(2):name,...args)};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
(async()=>{
 const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb(),{db,ids}=r;
 try{
  for(const file of ['0036_feed_reposts.sql','0037_profile_photo_v23.sql','0038_profile_cover_v23.sql','0039_profile_status_v23.sql','0040_profile_experience_v23.sql','0041_profile_education_v23.sql'])await db.exec(fs.readFileSync('src/db/migrations/'+file,'utf8'));
  for(const name of ['WELDOO_PROFILE_STATUS_V23_ENABLED','WELDOO_PROFILE_COVER_V23_ENABLED','WELDOO_PROFILE_PHOTO_V23_ENABLED','WELDOO_PROFILE_EXPERIENCE_V23_ENABLED','WELDOO_PROFILE_EDUCATION_V23_ENABLED','WELDOO_PROFILE_SKILLS_V21_ENABLED','WELDOO_ORGANISATION_PROFILE_V21_ENABLED'])process.env[name]='true';
  const {getHomeProfileIdentity}=require(root+'/src/lib/home/profile-card.ts');
  const {getNetworkDirectoryPage}=require(root+'/src/lib/network/queries.ts');
  const {professionalDetailsColumns}=require(root+'/src/lib/profile/skills.ts');
  for(const role of ['professional','company','training_provider']){
   const owner=ids[role],photo='https://local.example/storage/v1/object/public/avatars/'+owner+'/review.webp',cover='https://local.example/storage/v1/object/public/covers/'+owner+'/review.webp';
   const before=(await r.as(owner,'select display_name,bio,headline,location from profiles where id=$1',[owner])).rows[0];
   await r.as(owner,'select save_profile_photo_v23($1)',[photo]);await r.as(owner,'select save_profile_cover_v23($1,23.5,78)',[cover]);await r.as(owner,"select save_profile_status_v23('hiring')");
   if(role==='professional'){
    await r.as(owner,'select save_profile_experience_v23($1)',[JSON.stringify([{role:'Engineer',company:'Entered employer',period:'2020 – Present',description:'Saved line 1\nSaved line 2'}])]);
    await r.as(owner,'select save_profile_education_v23($1)',[JSON.stringify([{degree:'Declared diploma',institution:'Entered school',period:'2019'}])]);
    const details=await r.client(owner).from('professional_profiles').select(professionalDetailsColumns()).eq('profile_id',owner).maybeSingle();assert.equal(details.error,null);assert.equal(details.data.current_status,'hiring');assert.equal(details.data.experience_entries.length,1);assert.equal(details.data.education_entries.length,1);
   }
   assert.deepEqual((await r.as(owner,'select display_name,bio,headline,location from profiles where id=$1',[owner])).rows[0],before);
   const auth={profileId:owner,profileType:role,displayName:before.display_name,avatarUrl:null,location:before.location,publicProfileHref:null};
   const home=await getHomeProfileIdentity(r.client(owner),auth);assert.equal(home.currentStatus,'hiring');assert.equal(home.avatar,role==='professional'?null:photo);assert.equal(home.cover,cover);assert.deepEqual(home.coverPosition,{x:23.5,y:78});
   const directory=await getNetworkDirectoryPage(r.client(owner),1,{},owner);assert.ok(directory.items.every(person=>person.targetProfileId!==owner));assert.ok(directory.items.length>0);
   await r.as(owner,'select save_profile_cover_v23(null,50,50)');const removed=await getHomeProfileIdentity(r.client(owner),auth);assert.equal(removed.cover,null);assert.equal(removed.currentStatus,'hiring');
  }
  await r.as(ids.professional,"select save_profile_status_v23('none')");
  const identity=await getHomeProfileIdentity(r.client(ids.professional),{profileId:ids.professional,profileType:'professional',displayName:'Owner',avatarUrl:null,location:null,publicProfileHref:null});assert.equal(identity.currentStatus,null);
  assert.equal((await r.as(ids.professional,'select availability from professional_profiles where profile_id=$1',[ids.professional])).rows[0].availability,'open_to_opportunities');
  console.log('PASS migrations 0036–0041 together, three-role photo/cover/status identity, professional history/education, unchanged base fields, Home/Network reads with all rollouts enabled and cover removal preserving status.');
 }finally{await r.idle();await db.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
