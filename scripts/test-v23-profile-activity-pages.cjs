/* eslint-disable @typescript-eslint/no-require-imports -- Exercises real profile pages with controlled read failures and account roles. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript'),root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let publishedCount=0;
let role='professional',viewer='owner',failure=null,missingBase=false;
const owner='11000000-0000-4000-8000-000000000001',other='11000000-0000-4000-8000-000000000002';
const row={id:owner,owner_profile_id:owner,display_name:'Owner',name:'Organisation',availability:'open_to_opportunities',bio:'Saved About',description:'Saved About',training_types:['TIG'],professional_roles:['welder'],skill_declarations:[],welding_processes:['TIG'],materials:[],positions:[],certifications:[],work_preferences:[],business_types:['service_provider'],current_status:'hiring'};
const session=()=>viewer==='guest'?null:viewer==='owner'?owner:other;
const client={auth:{getUser:async()=>({data:{user:session()?{id:session()}:null},error:null})},from(table){const q={select(){return q},eq(){return q},order(){return q},range:async()=>({data:[],count:publishedCount,error:null}),maybeSingle:async()=>({data:table===failure||table==='profiles'&&missingBase?null:{...row,profile_type:role},error:table===failure?{message:'Read unavailable'}:null})};return q}};
function AppShell(){};
Module._load=function(n,...a){if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>client};if(n==='@/lib/auth/session')return{get getAppShellIdentity(){return this.getAppShellAuth},getAppShellAuth:async()=>session()?{profileId:session(),profileType:role}:undefined,requireCompletedOnboarding:async()=>({profile:{id:owner,profile_type:role,display_name:'Owner'},user:{id:owner}})};if(n==='@/lib/network/queries')return{getConnectionActionState:async()=>({canConnect:viewer==='other',connectionStatus:viewer==='connected'?'accepted':'none',targetProfileId:owner})};if(n==='@/components/app/app-shell')return{AppShell};return load.call(this,n,...a)};
function find(tree,name){if(!tree||typeof tree!=='object')return[];if(Array.isArray(tree))return tree.flatMap(x=>find(x,name));return [...(typeof tree.type==='function'&&tree.type.name===name?[tree]:[]),...['children','tabs','actions','action','badges'].flatMap(k=>find(tree.props?.[k],name))];}

(async()=>{
 let cases=0;
 for(const[type,path,key,entityPath]of[['professional','professionals/[profileId]','profileId','professionals'],['company','companies/[companyId]','companyId','companies'],['training_provider','training-providers/[providerId]','providerId','training-providers']]){
  role=type;const page=require(root+'/src/app/'+path+'/page.tsx').default;
  for(viewer of ['owner','connected','other','guest']){
   const tree=await page({params:Promise.resolve({[key]:owner}),searchParams:Promise.resolve({tab:'activity',activityFilter:'posts'})});
   const activity=find(tree,'ProfileActivityContent');assert.equal(activity.length,1);assert.equal(activity[0].props.isOwner,viewer==='owner');assert.equal(activity[0].props.targetId,owner);assert.equal(activity[0].props.actor.href,'/'+entityPath+'/'+owner);assert.equal(activity[0].props.baseHref,'/'+entityPath+'/'+owner);
   assert.equal(find(tree,'OwnProfileTabs').length,viewer==='owner'?1:0);assert.equal(find(tree,'PublicProfileTabs').length,viewer==='owner'?0:1);assert.equal(find(tree,'OwnProfileTabContent').length,0);assert.equal(find(tree,'PublicProfileAboutCard').length,0);
   cases++;
  }
 }
 viewer='other';
 for(const [type,path,key] of [['company','companies/[companyId]','companyId'],['training_provider','training-providers/[providerId]','providerId']]) {
 role=type;
 const companyPage=require(root+'/src/app/'+path+'/page.tsx').default;
 for(publishedCount of [0,1]){
  const tree=await companyPage({params:Promise.resolve({[key]:owner}),searchParams:Promise.resolve({tab:'jobs'})});
  assert.equal(find(tree,'PublicProfileTabs')[0].props.showJobs,publishedCount>0);
  assert.equal(find(tree,'OrganisationPublicJobs').length,publishedCount>0?1:0);
  assert.equal(find(tree,'OwnProfileTabContent').length,0,'Public jobs never expose owner-only tabs');
  cases++;
 }
 }
 console.log('PASS '+cases+' Activity page cases: correct account target vs entity URL, owner/public navigation, actor identity and no unrelated private/About data.');
})().catch(e=>{console.error(e);process.exitCode=1});
