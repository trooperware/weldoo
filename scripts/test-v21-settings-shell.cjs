/* eslint-disable @typescript-eslint/no-require-imports -- Actual Settings server page with deterministic session identities; no mutation APIs called. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let auth,user,fail=false;Module._load=function(n,...a){if(n==='@/lib/auth/session')return{get getAppShellIdentity(){return this.getAppShellAuth},getAppShellAuth:async()=>{if(fail)throw Error('Read failure');return auth},getCurrentUser:async()=>user};if(n==='@/components/app/app-shell')return{AppShell:({children})=>children};return load.call(this,n,...a)};
const expand=t=>typeof t?.type==='function'&&['SettingsCard','SettingsComingSoon','SettingsRow'].includes(t.type.name)?t.type(t.props):t;
const els=t=>t!==expand(t)?els(expand(t)):t==null||typeof t!=='object'?[]:Array.isArray(t)?t.flatMap(els):[t,...els(t.props?.children)];
const text=t=>t!==expand(t)?text(expand(t)):t==null?'':typeof t==='string'||typeof t==='number'?String(t):Array.isArray(t)?t.map(text).join(' '):text(t.props?.children);
(async()=>{
 const {SETTINGS_TABS:tabs,parseSettingsSelection:parse,settingsHref}=require('../src/lib/settings/navigation.ts'),page=require('../src/app/settings/page.tsx').default;
 const render=p=>page({searchParams:Promise.resolve(p??{})});
 process.env.WELDOO_TEST_ACCOUNT_TOOLS_ENABLED='true';delete process.env.VERCEL_ENV;
 for(const tab of tabs){assert.equal(parse({tab:tab.value}).tab,tab.value);assert.equal(parse({tab:tab.value}).invalid,false)}
 for(const bad of ['unknown','//evil.test',['privacy'],['account','privacy'],'account#x'])assert.deepEqual(parse({tab:bad}),{tab:'account',invalid:true,activityWasReset:false});
 for(const role of ['professional','company','training_provider']){
  const base=role==='professional'?'/professionals/local-owner':role==='company'?'/companies/local-entity':'/training-providers/local-entity';
  auth={profileId:'local-owner',profileType:role,status:'active',onboardingCompleted:true,displayName:'Own account '+role,publicProfileHref:base};user={id:'local-owner',email:'very-long-local-account-name-for-layout@example.test',app_metadata:{provider:'email',providers:['email']},identities:[]};
  for(const tab of tabs){
   const tree=await render({tab:tab.value,profileId:'foreign-owner'}),nodes=els(tree),content=text(tree),nav=nodes.find(e=>e.props?.['aria-label']==='Settings sections'),links=els(nav).filter(e=>e.props?.href);
   assert.equal(links.length,5);assert.equal(links.filter(e=>e.props['aria-current']==='page').length,1);assert.equal(links.find(e=>e.props['aria-current']==='page').props.href,settingsHref(tab.value));assert.ok(nodes.some(e=>e.props?.role==='region'&&e.props['aria-label']===tab.label+' settings'));
   assert.ok(nodes.some(e=>e.props?.href==='/'&&e.props['aria-label']==='Back to Home'));
   if(tab.value==='account'){
    for(const value of [auth.displayName,user.email,'Test account tools'])assert.ok(content.includes(value));
    assert.ok(nodes.some(e=>e.props?.href===base));assert.ok(nodes.some(e=>e.props?.href===base+'?tab=jobs'));
    assert.ok(nodes.some(e=>e.props?.href==='/settings/linkedin-import'));assert.ok(nodes.some(e=>e.type?.name==='ResetTestActivityCard'));assert.ok(nodes.some(e=>e.type?.name==='DeleteTestAccountCard'));
    assert.equal(nodes.some(e=>e.props?.href==='/company/applications'),role==='company');
   }else{
    assert.ok(content.includes('Coming soon'));assert.ok(!nodes.some(e=>['input','select','form'].includes(e.type)));assert.ok(!nodes.some(e=>['ResetTestActivityCard','DeleteTestAccountCard'].includes(e.type?.name)));
    assert.ok(!content.includes(user.email));assert.ok(!content.includes('€12'));assert.ok(!content.includes('Upgrade to Pro'));
   }
  }
 }
 // Test tools stay hidden unless explicitly enabled, and always on Vercel production.
 auth={profileId:'local-owner',profileType:'professional',status:'active',onboardingCompleted:true,displayName:'Own account',publicProfileHref:'/professionals/local-owner'};user={id:'local-owner',email:'owner@example.test',app_metadata:{provider:'email',providers:['email']},identities:[]};
 for(const [enabled,vercel] of [[undefined,undefined],['false',undefined],['true','production']]){if(enabled===undefined)delete process.env.WELDOO_TEST_ACCOUNT_TOOLS_ENABLED;else process.env.WELDOO_TEST_ACCOUNT_TOOLS_ENABLED=enabled;if(vercel)process.env.VERCEL_ENV=vercel;const tree=await render(),nodes=els(tree);assert.ok(!text(tree).includes('Test account tools'));assert.ok(!nodes.some(e=>['ResetTestActivityCard','DeleteTestAccountCard'].includes(e.type?.name)));delete process.env.VERCEL_ENV}
 process.env.WELDOO_TEST_ACCOUNT_TOOLS_ENABLED='true';
 user.app_metadata={provider:'linkedin_oidc',providers:['linkedin_oidc']};assert.ok(text(await render()).includes('Review import'));
 assert.ok(text(await render({tab:'unknown'})).includes('Reset selection'));
 assert.ok(text(await render({status:'activity-reset'})).includes('Test activity has been reset'));assert.ok(!text(await render({tab:'notifications',status:'activity-reset'})).includes('Test activity has been reset'));
 fail=true;const failed=await render({tab:'privacy'});assert.ok(text(failed).includes('Settings could not load'));assert.ok(els(failed).some(e=>e.props?.href==='/settings?tab=privacy'));assert.ok(!els(failed).some(e=>e.type?.name==='DeleteTestAccountCard'));fail=false;
 for(const change of [()=>{user=null},()=>{auth=undefined},()=>{user.id='foreign-owner'},()=>{auth.status='inactive'}]){
  auth={profileId:'owner',profileType:'professional',status:'active',onboardingCompleted:true};user={id:'owner',app_metadata:{},identities:[]};change();await assert.rejects(()=>render({tab:'privacy'}),e=>e.message.includes('NEXT_REDIRECT')&&e.digest.includes('redirectTo=%2Fsettings%3Ftab%3Dprivacy'));
 }
 auth={profileId:'owner',profileType:'professional',status:'active',onboardingCompleted:false};user={id:'owner',app_metadata:{},identities:[]};await assert.rejects(()=>render(),/NEXT_REDIRECT/);
 console.log('PASS S01 actual server page: 3 roles × 5 panels, strict/duplicate tab recovery, canonical active URLs, own identity/role destinations and tools, LinkedIn/reset status, no pretend preferences/billing, test tools hidden unless enabled and never on production, guest/inactive/incomplete/session mismatch denial and recoverable read failure');
})().catch(e=>{console.error(e);process.exitCode=1});
