/* eslint-disable @typescript-eslint/no-require-imports -- Exercises real profile pages with controlled read failures and account roles. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript'),root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let role='professional',viewer='owner',failure=null,missingBase=false;
const owner='11000000-0000-4000-8000-000000000001',other='11000000-0000-4000-8000-000000000002';
const row={id:owner,owner_profile_id:owner,display_name:'Owner',name:'Organisation',availability:'open_to_opportunities',bio:'Saved About',description:'Saved About',training_types:['TIG'],professional_roles:['welder'],skill_declarations:[],welding_processes:['TIG'],materials:[],positions:[],certifications:[],work_preferences:[],business_types:['service_provider'],current_status:'hiring'};
const session=()=>viewer==='guest'?null:viewer==='owner'?owner:other;
const client={auth:{getUser:async()=>({data:{user:session()?{id:session()}:null},error:null})},from(table){const q={select(){return q},eq(){return q},maybeSingle:async()=>({data:table===failure||table==='profiles'&&missingBase?null:{...row,profile_type:role},error:table===failure?{message:'Read unavailable'}:null})};return q}};
function AppShell(){};
Module._load=function(n,...a){if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>client};if(n==='@/lib/auth/session')return{get getAppShellIdentity(){return this.getAppShellAuth},getAppShellAuth:async()=>session()?{profileId:session(),profileType:role}:undefined,requireCompletedOnboarding:async()=>({profile:{id:owner,profile_type:role,display_name:'Owner'},user:{id:owner}})};if(n==='@/lib/network/queries')return{getConnectionActionState:async()=>({canConnect:viewer==='other',connectionStatus:viewer==='connected'?'accepted':'none',targetProfileId:owner})};if(n==='@/components/app/app-shell')return{AppShell};return load.call(this,n,...a)};
function find(tree,name){if(!tree||typeof tree!=='object')return[];if(Array.isArray(tree))return tree.flatMap(x=>find(x,name));return [...(typeof tree.type==='function'&&tree.type.name===name?[tree]:[]),...['children','tabs','actions','action','badges'].flatMap(k=>find(tree.props?.[k],name))];}
(async()=>{
 let cases=0;
 for(const enabled of [false,true]){
  process.env.WELDOO_PROFILE_SKILLS_V21_ENABLED=String(enabled);process.env.WELDOO_ORGANISATION_PROFILE_V21_ENABLED=String(enabled);
  for(const[type,path,key,edit,table]of[['professional','professionals/[profileId]','profileId','profile','professional_profiles'],['company','companies/[companyId]','companyId','company','companies'],['training_provider','training-providers/[providerId]','providerId','training-provider','training_providers']]){
   role=type;const page=require(root+'/src/app/'+path+'/page.tsx').default,editPage=require(root+'/src/app/'+edit+'/edit/page.tsx').default;
   for(viewer of ['owner','connected','other','guest'])for(const tab of ['about','people','jobs','events','courses']){
    const tree=await page({params:Promise.resolve({[key]:owner}),searchParams:Promise.resolve({tab})});
    assert.equal(find(tree,'OwnProfileTabs').length,viewer==='owner'?1:0);
    assert.equal(find(tree,'OwnProfileTabContent').length,viewer==='owner'&&tab!=='about'?1:0);
    const buttons=find(tree,'ProfileMessageButton');assert.equal(buttons.length,1);assert.equal(buttons[0].props.canMessage,viewer==='connected');
    assert.equal(find(tree,'ConnectionActionButton')[0].props.item.canConnect,viewer==='other');
    const about=find(tree,'PublicProfileAboutCard');if(about.length)assert.equal(Boolean(about[0].props.editHref),viewer==='owner');
    const skills=find(tree,'ProfessionalSkillsCard');assert.equal(skills.length,enabled&&type==='professional'&&(viewer!=='owner'||tab==='about')?1:0);if(skills.length)assert.equal(skills[0].props.isOwner,viewer==='owner');
    cases++;
   }
   viewer='owner';failure=table;await assert.rejects(editPage,/Could not load/);failure=null;
   if(type==='professional'){
    failure='profiles';await assert.rejects(editPage,/Could not load your profile/);await assert.rejects(()=>page({params:Promise.resolve({profileId:owner}),searchParams:Promise.resolve({})}),/Could not load this profile/);failure=null;missingBase=true;await assert.rejects(editPage,/Could not load your profile/);missingBase=false;
   }
   const editTree=await editPage();const form=find(editTree,type==='professional'?'ProfessionalProfileForm':type==='company'?'CompanyProfileForm':'TrainingProviderProfileForm')[0];assert.ok(form);assert.equal(form.props[type==='professional'?'structuredSkillsEnabled':'organisationDetailsEnabled'],enabled);
  }
 }
 console.log('PASS '+cases+' actual page cases: three types, four viewers, five tabs, rollout off/on; controls remain owner/connection-specific');
 console.log('PASS failed/missing professional base reads never offer an empty editor; all detail read errors fail safely');
})().catch(e=>{console.error(e);process.exitCode=1});
