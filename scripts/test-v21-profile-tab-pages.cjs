/* eslint-disable @typescript-eslint/no-require-imports -- Inspects the actual page trees with isolated authentication and query providers. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript'),root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
const owner='11000000-0000-4000-8000-000000000001',other='11000000-0000-4000-8000-000000000002';let session=owner,type='professional',reads=[];
const base={id:owner,owner_profile_id:owner,display_name:'Local owner',name:'Local organisation',profile_type:type,availability:'open_to_opportunities',training_types:['TIG'],professional_roles:[],skill_declarations:[],welding_processes:[],materials:[],positions:[],certifications:[],work_preferences:[],business_types:[],current_status:'none'};
const client={auth:{getUser:async()=>({data:{user:session?{id:session}:null}})},from(table){const q={select(){return q},eq(){return q},maybeSingle:async()=>{reads.push(table);return{data:{...base,profile_type:type},error:null}}};return q}};
function AppShell(){};
Module._load=function(n,...a){if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>client};if(n==='@/lib/auth/session')return{get getAppShellIdentity(){return this.getAppShellAuth},getAppShellAuth:async()=>({profileId:session,profileType:type})};if(n==='@/lib/network/queries')return{getConnectionActionState:async()=>({canConnect:session===other,connectionStatus:'none',targetProfileId:owner})};if(n==='@/components/app/app-shell')return{AppShell};return load.call(this,n,...a)};
function find(tree,name){if(!tree||typeof tree!=='object')return[];if(Array.isArray(tree))return tree.flatMap(x=>find(x,name));const result=typeof tree.type==='function'&&tree.type.name===name?[tree]:[];return [...result,...find(tree.props?.children,name),...find(tree.props?.tabs,name)];}
(async()=>{
 for(const[path,key,role]of[['professionals/[profileId]','profileId','professional'],['companies/[companyId]','companyId','company'],['training-providers/[providerId]','providerId','training_provider']]){
  type=role;const page=require(root+'/src/app/'+path+'/page.tsx').default;
  for(const tab of ['about','people','jobs','events','courses']){
   for(const viewer of ['owner','other','guest']){
    session=viewer==='owner'?owner:viewer==='other'?other:null;reads=[];
    const tree=await page({params:Promise.resolve({[key]:owner}),searchParams:Promise.resolve({tab,peoplePage:'2'})});
    assert.equal(find(tree,'OwnProfileTabs').length,viewer==='owner'?1:0);
    assert.equal(find(tree,'PublicProfileStatsCard').length,viewer==='owner'?0:1);
    assert.equal(find(tree,'OwnProfileTabContent').length,viewer==='owner'&&tab!=='about'?1:0);
    assert.equal(find(tree,'PublicProfileAboutCard').length,viewer!=='owner'||tab==='about'?1:0);
    assert.ok(reads.every(t=>['profiles','professional_profiles','companies','training_providers'].includes(t)));
    if(viewer==='owner'&&tab!=='about'){const element=find(tree,'OwnProfileTabContent')[0];assert.equal(element.props.ownerId,owner);assert.equal(element.props.profileType,role);assert.equal(element.props.selection.tab,tab);}
   }
  }
  session=owner;const invalid=await page({params:Promise.resolve({[key]:owner}),searchParams:Promise.resolve({tab:'not-a-tab'})});assert.equal(find(invalid,'OwnProfileTabContent').length,0);assert.equal(find(invalid,'PublicProfileAboutCard').length,1);
  console.log('PASS '+role+' actual page: five owner tabs, owner-only private content, visitor URL tampering stays public, own statistics removed and invalid tab falls back to About');
 }
})().catch(e=>{console.error(e);process.exitCode=1});
