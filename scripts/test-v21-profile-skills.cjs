/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS hooks load the real TypeScript route with an isolated database client. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),root=process.cwd(),ts=require('typescript'),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {professionalProfileSchema,skillDeclarationsSchema}=require('../src/lib/validators/professional-profile.ts');
const {mergeSavedSkills,legacySkillArrays,professionalDetailsColumns}=require('../src/lib/profile/skills.ts');
const {suggestedSkillGroups}=require('../src/lib/constants/profile-skills.ts');
const skill={group:'welding_process',value:'TIG',skill:true,certification:false};
const sample={displayName:'Local owner',availability:'open_to_opportunities',weldingProcesses:'TIG, Legacy process',materials:'Stainless steel',positions:'Senior Welding Engineer',professionalRoles:'["welder","welding_inspector"]',skillDeclarations:JSON.stringify([skill])};
assert.ok(professionalProfileSchema.safeParse(sample).success);
assert.deepEqual(professionalProfileSchema.parse({...sample,weldingProcesses:'["TIG","custom, with comma"]'}).weldingProcesses,['TIG','custom, with comma']);
assert.deepEqual(professionalProfileSchema.parse({...sample,positions:'["Saved position, with comma"]'}).positions,['Saved position, with comma']);
for(const invalid of ['["admin"]','["welder","welder"]','not JSON'])assert.equal(professionalProfileSchema.safeParse({...sample,professionalRoles:invalid}).success,false);
for(const invalid of [[{...skill,verified:true}],[{...skill,skill:'true'}],[{...skill,skill:false}],[skill,skill],[{...skill,group:'admin'}],Array.from({length:25},(_,i)=>({...skill,value:'item'+i}))])assert.equal(skillDeclarationsSchema.safeParse(invalid).success,false);
assert.equal(professionalProfileSchema.safeParse({...sample,availability:'hiring'}).success,false);
const merged=mergeSavedSkills([{...skill,skill:false,certification:true}],{welding_processes:['TIG','Legacy process'],positions:['Senior Welding Engineer']});assert.deepEqual(legacySkillArrays(merged).weldingProcesses,['TIG','Legacy process']);assert.equal(merged.find(s=>s.value==='Senior Welding Engineer').certification,false);
assert.deepEqual(legacySkillArrays([{...skill,skill:false,certification:true}]).weldingProcesses,[]);assert.deepEqual(legacySkillArrays([]).positions,[]);
assert.ok(suggestedSkillGroups(['welder','welding_inspector']).includes('inspection_method'));assert.equal(suggestedSkillGroups(['human_resources']).includes('welder_type'),false);
console.log('PASS schema, limits, independent declarations, legacy preservation and related groups');
let session='11000000-0000-4000-8000-000000000001',role='professional',calls=[],fail=false;
const client={auth:{getUser:async()=>({data:{user:session?{id:session}:null},error:null})},from(){const q={select(){return q},eq(){return q},maybeSingle:async()=>({data:{id:session,profile_type:role},error:null})};return q},rpc:async(name,payload)=>{calls.push({name,payload});return{error:fail?{message:'local failure'}:null}}};
Module._load=function(n,...a){if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>client};return load.call(this,n,...a)};
const {POST}=require('../src/app/api/profile/professional/route.ts');
function request(data=sample){const f=new FormData();for(const[k,v]of Object.entries(data))f.set(k,v);f.set('profileId','unrelated-owner');return new Request('http://local/api/profile/professional',{method:'POST',body:f});}
(async()=>{
 process.env.WELDOO_PROFILE_SKILLS_V21_ENABLED='false';assert.equal(professionalDetailsColumns().includes('professional_roles'),false);assert.equal((await POST(request())).status,409);assert.equal(calls.length,0);
 process.env.WELDOO_PROFILE_SKILLS_V21_ENABLED='true';assert.ok(professionalDetailsColumns().includes('professional_roles'));
 session=null;assert.equal((await POST(request())).status,401);session='11000000-0000-4000-8000-000000000001';role='company';assert.equal((await POST(request())).status,403);role='professional';
 assert.equal((await POST(request({...sample,professionalRoles:'["admin"]'}))).status,400);assert.equal(calls.length,0);
 const old={...sample};delete old.professionalRoles;delete old.skillDeclarations;assert.equal((await POST(request(old))).status,409);assert.equal(calls.length,0);
 const response=await POST(request());assert.equal(response.status,200);assert.equal((await response.json()).publicProfileUrl,'/professionals/'+session);assert.equal(calls[0].name,'save_professional_profile_v21');assert.deepEqual(calls[0].payload.professional_data.welding_processes,['TIG']);assert.equal(calls[0].payload.professional_data.profile_id,undefined);assert.equal(calls[0].payload.base_data.id,undefined);
 fail=true;const error=await POST(request());assert.equal(error.status,400);assert.equal((await error.json()).status,'error');console.log('PASS rollout gate, 401/403/400 without writes, stale editor rejection, RPC payload and failure response');
})().catch(e=>{console.error(e);process.exitCode=1});
