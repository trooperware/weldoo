/* eslint-disable @typescript-eslint/no-require-imports -- Isolated identity selection and ownership checks. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript'),root=process.cwd(),resolve=Module._resolveFilename;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
(async()=>{const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb();try{
 const {getHomeProfileIdentity}=require('../src/lib/home/profile-card.ts');
 const {db,ids}=r;
 await db.query("update profiles set cover_url='https://local.example/pro-cover.jpg' where id=$1",[ids.professional]);
 await db.query("update companies set name='Centre name must not leak',cover_url='https://local.example/company-cover.jpg',logo_url='https://local.example/company-logo.png',location='Company location' where owner_profile_id=$1",[ids.company]);
 await db.query("update training_providers set name='Own training centre',cover_url='https://local.example/centre-cover.jpg',logo_url='https://local.example/centre-logo.png',location='Centre location' where owner_profile_id=$1",[ids.training_provider]);
 const auth=(role)=>({profileId:ids[role],profileType:role,displayName:'Account owner',avatarUrl:null,location:'Account location',publicProfileHref:'/fallback'});
 const professional=await getHomeProfileIdentity(r.client(ids.professional),auth('professional'));assert.equal(professional.cover,'https://local.example/pro-cover.jpg');assert.equal(professional.name,'Account owner');
 const company=await getHomeProfileIdentity(r.client(ids.company),auth('company'));assert.equal(company.cover,'https://local.example/company-cover.jpg');assert.equal(company.location,'Company location');assert.ok(company.href.startsWith('/companies/'));
 const centre=await getHomeProfileIdentity(r.client(ids.training_provider),auth('training_provider'));assert.equal(centre.name,'Own training centre');assert.equal(centre.avatar,'https://local.example/centre-logo.png');assert.ok(centre.href.startsWith('/training-providers/'));
 const missing=await getHomeProfileIdentity(r.client(ids.other),{...auth('company'),profileId:ids.other});assert.equal(missing.name,'Account owner');assert.equal(missing.cover,null);assert.equal(missing.href,'/fallback');
 const failed=await getHomeProfileIdentity(r.client(ids.company,{failTable:'companies'}),auth('company'));assert.equal(failed.cover,null);assert.equal(failed.name,'Account owner');
 await db.exec('reset role');
 await db.query('update profiles set cover_url=null where id=$1',[ids.professional]);assert.equal((await getHomeProfileIdentity(r.client(ids.professional),auth('professional'))).cover,null);
 console.log('PASS professional/company/centre covers, entity identity, correct profile routes, owner filtering, missing-cover/entity and read-error fallback.');
 }finally{await r.db.close()}})().catch(e=>{console.error(e);process.exitCode=1});
