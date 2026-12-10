/* eslint-disable @typescript-eslint/no-require-imports -- Isolated clock/calendar checks. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript');
const resolve=Module._resolveFilename;Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?process.cwd()+'/src/'+n.slice(2):n,...a)};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,f);
const {createClient}=require('@supabase/supabase-js');
const config='../.tmp/v23-jobs-local/local-status.json';
const local=fs.existsSync(config)?JSON.parse(fs.readFileSync(config,'utf8')):null;
if(local)assert.match(local.API_URL,/^http:\/\/127\.0\.0\.1:/);
process.env.WELDOO_ACADEMY_CATALOG_V23_ENABLED='true';
const {getOwnProfileTabData}=require('../src/lib/profile/own-tab-queries.ts');
async function check(client,id,role){
 const result=await getOwnProfileTabData(client,id,role,{tab:'courses',pages:{}});
 assert.deepEqual(result.sections.map(s=>s.key).sort(),(role==='professional'?['saved','enrolled']:['created','saved','enrolled']).sort());
 assert.equal(await getOwnProfileTabData(client,'00000000-0000-4000-8000-000000000001',role,{tab:'courses',pages:{}}),null);
 console.log('PASS A28 '+role+' private Courses sections: '+result.sections.map(s=>s.title+' ('+s.items.length+')').join(', '));
}
(async()=>{
 const roles=['professional','company','training_provider'];
 if(!local){
  const review=await require('./test-support/events-db.cjs').createEventsDb();
  try{
   await require('./test-support/event-covers-db.cjs').addOrganisationEventSchema(review);
   await review.db.exec(fs.readFileSync("src/db/migrations/0056_academy_catalog_metrics.sql","utf8"));
   await review.db.exec(fs.readFileSync('src/db/migrations/0061_academy_learning_progress.sql','utf8'));
   for(const role of roles)await check(review.client(review.ids[role]),review.ids[role],role);
  }finally{await review.db.close();}
  return;
 }
 for(const role of roles){
 const client=createClient(local.API_URL,local.ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
 const auth=await client.auth.signInWithPassword({email:role+'@review.local',password:'Weldoo-local-J11-2026!'});assert.ifError(auth.error);const id=auth.data.user.id;
 await check(client,id,role);
 await client.auth.signOut({scope:'local'});
}})().catch(e=>{console.error(e.message);process.exitCode=1});
