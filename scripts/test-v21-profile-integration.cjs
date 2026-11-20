/* eslint-disable @typescript-eslint/no-require-imports -- Runs real save routes, activity, feed and directory queries on one isolated database. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript'),root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {createIntegrationDb}=require('./test-support/profile-integration-db.cjs');let client;
Module._load=function(n,...a){if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>client};return load.call(this,n,...a)};
const {getOwnProfileTabData}=require('../src/lib/profile/own-tab-queries.ts'),{getNetworkDirectoryPage,getConnectionActionState}=require('../src/lib/network/queries.ts'),{getFeedPage}=require('../src/lib/feed/queries.ts');
const posts={professional:require('../src/app/api/profile/professional/route.ts').POST,company:require('../src/app/api/profile/company/route.ts').POST,training_provider:require('../src/app/api/profile/training-provider/route.ts').POST};
function request(data){const form=new FormData();for(const[k,v]of Object.entries(data))form.set(k,typeof v==='string'?v:JSON.stringify(v));form.set('profileId','unrelated');form.set('ownerProfileId','unrelated');return new Request('http://local/profile',{method:'POST',body:form})}
(async()=>{
 process.env.WELDOO_PROFILE_SKILLS_V21_ENABLED='true';process.env.WELDOO_ORGANISATION_PROFILE_V21_ENABLED='true';const r=await createIntegrationDb(),{ids}=r;
 try{
  await r.db.exec(fs.readFileSync("src/db/migrations/0036_feed_reposts.sql","utf8"));
  const expected={professional:'/professionals/'+ids.professional,company:'/companies/'+ids.companyEntity,training_provider:'/training-providers/'+ids.providerEntity};
  for(const role of Object.keys(posts)){
   client=r.client(ids[role]);const beforeTabs={};for(const tab of ['people','jobs','events','courses'])beforeTabs[tab]=await getOwnProfileTabData(client,ids[role],role,{tab,pages:{}});
   const professional={displayName:'Saved professional',bio:'Saved About\nSecond line',availability:'open_to_opportunities',professionalRoles:['welder','welding_inspector'],skillDeclarations:[{group:'welding_process',value:'TIG',skill:true,certification:false},{group:'material',value:'Saved material, retained',skill:true,certification:false},{group:'welding_position',value:'Senior Welding Engineer',skill:true,certification:false},{group:'inspection_method',value:'UT',skill:false,certification:true}],certifications:'Legacy qualification',workPreferences:'Remote'};
   const organisation={name:'Saved '+role,description:'Saved About\nSecond line',currentStatus:'hiring',businessTypes:['manufacturer_producer','service_provider'],sector:'Welding & Fabrication',companySize:'11–50 employees',trainingTypes:['TIG training','Custom offer, retained']};
   const response=await posts[role](request(role==='professional'?professional:organisation));assert.equal(response.status,200);assert.equal((await response.json()).publicProfileUrl,expected[role]);
   const base=await client.from('profiles').select('*').eq('id',ids[role]).maybeSingle();assert.equal(base.data.bio.replaceAll('\r\n','\n'),'Saved About\nSecond line');assert.equal(base.data.display_name,role==='professional'?'Saved professional':'Saved '+role);
   for(const tab of ['people','jobs','events','courses']){const after=await getOwnProfileTabData(client,ids[role],role,{tab,pages:{}});assert.deepEqual(JSON.parse(JSON.stringify(after,(key,value)=>key==='subtitle'?undefined:value)),JSON.parse(JSON.stringify(beforeTabs[tab],(key,value)=>key==='subtitle'?undefined:value))); }
   const directory=await getNetworkDirectoryPage(client,1,{},ids[role]);assert.ok(directory.totalCount>0);assert.ok(!directory.items.some(p=>p.targetProfileId===ids[role]));
   for(const otherRole of Object.keys(posts).filter(k=>k!==role))assert.equal(directory.items.find(p=>p.targetProfileId===ids[otherRole]).href,expected[otherRole]);
   const feed=await getFeedPage(1,ids[role]);assert.equal(feed.items.length,3);for(const otherRole of Object.keys(posts)){const item=feed.items.find(p=>p.post.author_profile_id===ids[otherRole]);assert.equal(item.author.publicProfileHref,expected[otherRole]);assert.equal(item.canManage,otherRole===role);}
   console.log('PASS '+role+': atomic API save/read, entity URL, private activity preserved, directory and Home author navigation');
  }
  client=r.client(ids.professional);const details=await client.from('professional_profiles').select('*').eq('profile_id',ids.professional).maybeSingle();assert.deepEqual(details.data.materials,['Saved material, retained']);assert.deepEqual(details.data.positions,['Senior Welding Engineer']);assert.deepEqual(details.data.certifications,['Legacy qualification']);assert.equal(details.data.skill_declarations.find(s=>s.value==='UT').skill,false);
  const filtered=await getNetworkDirectoryPage(client,1,{process:'TIG'},null);assert.ok(filtered.items.some(p=>p.targetProfileId===ids.professional&&p.tags.includes('Open to work')));
  for(const target of [ids.professional,ids.company,ids.training_provider])for(const [identity,status]of[[null,'none'],[ids.connected,'accepted'],[ids.other,'none']]){const c=r.client(identity);assert.equal((await getConnectionActionState(c,identity,target)).connectionStatus,status);}
  client=r.client(null);const guestFeed=await getFeedPage(1);assert.ok(guestFeed.items.every(p=>!p.canManage&&!p.canInteract));
  const guestDirectory=await getNetworkDirectoryPage(client,1,{},null);for(const role of Object.keys(posts))assert.equal(guestDirectory.items.find(p=>p.targetProfileId===ids[role]).href,expected[role]);
  console.log('PASS shared legacy filter identity, independent certification, actual connection states and public navigation');
 }finally{await r.idle();await r.db.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
