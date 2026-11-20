/* eslint-disable @typescript-eslint/no-require-imports -- Exercises owned identity/status reads and the real Home card without live data writes. */
const assert = require('node:assert/strict'), fs = require('node:fs'), Module = require('node:module'), { test } = require('node:test'), ts = require('typescript');
const root = process.cwd(), resolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
for(const ext of ['.ts','.tsx']) require.extensions[ext]=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,filename);
const React = require('react'), { renderToStaticMarkup } = require('react-dom/server');
const { getHomeProfileIdentity } = require(root + '/src/lib/home/profile-card.ts');
const { HomeProfileCard } = require(root + '/src/components/feed/home-profile-card.tsx');
const auth = (role) => ({ profileId:'owner',profileType:role,displayName:'Own member',avatarUrl:null,location:'Own location',publicProfileHref:'/professionals/owner',onboardingCompleted:true });
function client({ availability='open_to_opportunities', currentStatus='hiring', failure, differentOwner=false, coverUrl=null, coverX=50, coverY=50, professionalStatus='none' }={}) {
 const reads=[];
 const rows={ profiles:{id:'owner',cover_url:coverUrl,cover_position_x:coverX,cover_position_y:coverY},professional_profiles:{current_status:professionalStatus,profile_id:'owner',availability},companies:{id:'company',owner_profile_id:differentOwner?'other':'owner',name:'Own company',logo_url:null,cover_url:coverUrl,cover_position_x:coverX,cover_position_y:coverY,location:'Own city',current_status:currentStatus},training_providers:{id:'school',owner_profile_id:'owner',name:'Own school',logo_url:null,cover_url:coverUrl,cover_position_x:coverX,cover_position_y:coverY,location:'Own city',current_status:currentStatus} };
 return { reads,from(table){return{select(columns){return{eq(key,value){reads.push({table,columns,key,value});return{async maybeSingle(){if(failure===table)return{data:null,error:{message:'Controlled failure'}}; const row=rows[table];return{data:row?.[key]===value?Object.fromEntries(columns.split(',').map(c=>c.trim()).map(c=>[c,row[c]])):null,error:null};}};}};}};}};
}

test('Open to work reflects only the saved professional availability of the current owner', async()=>{
 const db=client();const result=await getHomeProfileIdentity(db,auth('professional'));assert.equal(result.currentStatus,'open_to_work');
 assert.ok(db.reads.every(read=>read.value==='owner'));
 for(const availability of ['available','not_available'])assert.equal((await getHomeProfileIdentity(client({availability}),auth('professional'))).currentStatus,null);
});

test('Company and School use declared Hiring only when its existing rollout is enabled', async()=>{
 process.env.WELDOO_ORGANISATION_PROFILE_V21_ENABLED='true';
 for(const role of ['company','training_provider']){
  const db=client(); const result=await getHomeProfileIdentity(db,auth(role)); assert.equal(result.currentStatus,'hiring');assert.ok(db.reads.every(read=>read.key==='owner_profile_id'&&read.value==='owner'));
  assert.equal((await getHomeProfileIdentity(client({currentStatus:'none'}),auth(role))).currentStatus,null);
  assert.equal(db.reads.some(read=>read.table==='jobs'),false);
 }
});

test('rollout disabled never selects a missing status column or invents Hiring', async()=>{
 process.env.WELDOO_ORGANISATION_PROFILE_V21_ENABLED='false';const db=client();assert.equal((await getHomeProfileIdentity(db,auth('company'))).currentStatus,null);assert.equal(db.reads.some(read=>read.columns.includes('current_status')),false);
});

test('unavailable or unrelated rows produce no status and keep the owned fallback identity', async()=>{
 process.env.WELDOO_ORGANISATION_PROFILE_V21_ENABLED='true';
 for(const role of ['company','training_provider','professional']){
  const table=role==='professional'?'professional_profiles':role==='company'?'companies':'training_providers';
  assert.equal((await getHomeProfileIdentity(client({failure:table}),auth(role))).currentStatus,null);
 }
 const result=await getHomeProfileIdentity(client({differentOwner:true}),auth('company'));assert.equal(result.name,'Own member');assert.equal(result.currentStatus,null);
});

test('the card shows saved status without adding a status action, and Edit profile opens the owned public profile', async()=>{
 process.env.WELDOO_ORGANISATION_PROFILE_V21_ENABLED='true';
 for(const role of ['professional','company','training_provider']){
  const account=auth(role),identity=await getHomeProfileIdentity(client(),account);
  const html=renderToStaticMarkup(React.createElement(HomeProfileCard,{auth:account,identity,profileActionHref:'/editor',profileTypeLabel:role}));
  assert.match(html,role==='professional'?/Open to work/:/Hiring/);
  assert.ok((html.match(/<a[^>]*>/g)??[]).some(tag=>tag.includes('href="'+identity.href+'"')));
  assert.doesNotMatch(html,/href="\/editor"/);assert.doesNotMatch(html,/<button/);
 }
});

test('saved cover position reaches the Home card for all three roles only when the cover rollout is enabled',async()=>{
 process.env.WELDOO_PROFILE_COVER_V23_ENABLED='true';
 for(const role of ['professional','company','training_provider']){
  const account=auth(role),db=client({coverUrl:'https://local.example/review.webp',coverX:23.5,coverY:78}),identity=await getHomeProfileIdentity(db,account);
  assert.deepEqual(identity.coverPosition,{x:23.5,y:78});assert.ok(db.reads.some(read=>read.columns.includes('cover_position_x')));
  const html=renderToStaticMarkup(React.createElement(HomeProfileCard,{auth:account,identity,profileActionHref:'/editor',profileTypeLabel:role}));assert.match(html,/object-position:23.5% 78%/);
 }
 process.env.WELDOO_PROFILE_COVER_V23_ENABLED='false';const db=client();await getHomeProfileIdentity(db,auth('professional'));assert.equal(db.reads.some(read=>read.columns.includes('cover_position_x')),false);
});

test('explicit v23 professional status overrides availability and supports Hiring, while disabled rollout keeps legacy queries',async()=>{
 process.env.WELDOO_PROFILE_STATUS_V23_ENABLED='true';
 assert.equal((await getHomeProfileIdentity(client({professionalStatus:'none'}),auth('professional'))).currentStatus,null);
 assert.equal((await getHomeProfileIdentity(client({professionalStatus:'hiring'}),auth('professional'))).currentStatus,'hiring');
 assert.equal((await getHomeProfileIdentity(client({professionalStatus:'open_to_work',availability:'not_available'}),auth('professional'))).currentStatus,'open_to_work');
 process.env.WELDOO_ORGANISATION_PROFILE_V21_ENABLED='false';assert.equal((await getHomeProfileIdentity(client(),auth('company'))).currentStatus,'hiring');
 process.env.WELDOO_PROFILE_STATUS_V23_ENABLED='false';const db=client();await getHomeProfileIdentity(db,auth('professional'));assert.equal(db.reads.some(read=>read.columns.includes('current_status')),false);
});
