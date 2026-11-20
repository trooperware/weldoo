/* eslint-disable @typescript-eslint/no-require-imports -- Actual organisation filters against disposable PostgreSQL and RLS. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript'),root=process.cwd(),resolve=Module._resolveFilename;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
(async()=>{
 const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb(),{db,ids}=r;
 try{
  process.env.WELDOO_ORGANISATION_PROFILE_V21_ENABLED='true';
  await db.query("update companies set business_types=array['manufacturer_producer']");
  await db.query("update training_providers set business_types=array['distributor_wholesaler','service_provider']");
  const {getNetworkDirectoryPage}=require(root+'/src/lib/network/queries.ts');
  for(const actor of [null,ids.professional,ids.company,ids.training_provider]){
   const result=await getNetworkDirectoryPage(r.client(actor),1,{businessType:['manufacturer_producer','service_provider']},actor);
   assert.equal(result.totalCount,[ids.company,ids.training_provider].includes(actor)?1:2);
   assert.ok(result.items.every(i=>i.type!=='professional'&&i.targetProfileId!==actor));
   assert.ok(result.items.every(i=>i.href.endsWith(i.id)&&i.id!==i.targetProfileId));
  }
  const service=await getNetworkDirectoryPage(r.client(null),1,{businessType:['service_provider']});assert.equal(service.items.length,1);assert.equal(service.items[0].type,'training_provider');
  console.log('PASS PostgreSQL Business OR/overlap and RLS: Company/School fields, own-profile exclusion for all roles, guest reads and correct entity/account identities.');
 }finally{await r.idle();await db.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
