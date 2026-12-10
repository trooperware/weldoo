/* eslint-disable @typescript-eslint/no-require-imports -- Exercises page access using isolated session results; no external logins. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const { test } = require('node:test');
const ts = require('typescript');
const root = process.cwd(), resolve = Module._resolveFilename, load = Module._load;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
let claims = null, authError = null, configured = true, refresh = false;
Module._load = function (name, ...args) {
  if (name === '@/lib/env') return { hasPublicSupabaseEnv: () => configured, getPublicSupabaseEnv: () => ({url:'https://supabase.test',anonKey:'test'}) };
  if (name === '@/lib/supabase/performance') return {getSupabaseDiagnosticFetch: () => fetch};
  if (name === '@supabase/ssr') return {createServerClient: (_url,_key,options) => ({auth:{getClaims:async()=>{
    if(refresh) options.cookies.setAll([{name:'sb-test',value:'refreshed',options:{httpOnly:true,path:'/'}}]);
    return {data:{claims},error:authError};
  }}})};
  return load.call(this,name,...args);
};
const {NextRequest} = require('next/server');
const {updateSupabaseSession} = require(root+'/src/lib/supabase/middleware.ts');
const req = (path,options) => new NextRequest('https://weldoo.test'+path,options);

test('guests cannot browse any community section or direct detail',async()=>{
 for(const path of ['/','/network','/events','/academy','/jobs','/marketplace','/professionals/person','/companies/company','/training-providers/school','/events/event','/academy/course','/posts/post','/settings','/onboarding','/events/item.png']) {
  const r=await updateSupabaseSession(req(path));assert.equal(r.status,307,path);
  const url=new URL(r.headers.get('location'));assert.equal(url.pathname,'/auth/sign-in');assert.equal(url.searchParams.get('redirectTo'),path);
  assert.match(r.headers.get('cache-control'),/no-store/);
 }
});
test('login, registration, recovery, OAuth and static files avoid redirect loops',async()=>{
 for(const path of ['/auth/sign-in','/auth/sign-up','/auth/forgot-password','/auth/reset-password','/auth/oauth','/auth/callback','/favicon.ico','/fonts/albert-sans/albert-sans-latin.woff2','/_next/image','/api/feed','/site-access']) assert.equal((await updateSupabaseSession(req(path))).status,200,path);
});
test('filters survive sign-in while internal RSC parameters are removed',async()=>{
 const r=await updateSupabaseSession(req('/jobs?q=TIG&country=ES&_rsc=temporary'));const url=new URL(r.headers.get('location'));
 assert.equal(url.origin,'https://weldoo.test');assert.equal(url.searchParams.get('redirectTo'),'/jobs?q=TIG&country=ES');
});
test('verified sessions continue and refreshed cookies are retained',async()=>{
 claims={sub:'test-member'};refresh=true;
 const r=await updateSupabaseSession(req('/academy'));assert.equal(r.status,200);assert.equal(r.cookies.get('sb-test').value,'refreshed');
 claims=null;const guest=await updateSupabaseSession(req('/academy'));assert.equal(guest.status,307);assert.equal(guest.cookies.get('sb-test').value,'refreshed');refresh=false;
});
test('invalid claims and missing configuration cannot expose pages',async()=>{
 claims={sub:'test-member'};authError={message:'Invalid token'};assert.equal((await updateSupabaseSession(req('/events'))).status,307);
 authError=null;claims=null;configured=false;assert.equal((await updateSupabaseSession(req('/events'))).status,307);assert.equal((await updateSupabaseSession(req('/auth/sign-in'))).status,200);configured=true;
});
test('unauthenticated POST does not replay its body to login',async()=>{
 assert.equal((await updateSupabaseSession(req('/settings',{method:'POST',body:'test'}))).status,303);
});
test('APIs without a sign-in cookie are refused before reading any data',()=>{
 const {apiRequiresSession,hasSessionCookie}=require(root+'/src/lib/auth/page-access.ts');
 for(const path of ['/api/feed','/api/network','/api/events/calendar'])assert.equal(apiRequiresSession(path),true,path);
 for(const path of ['/auth/callback','/site-access','/api/dev/health'])assert.equal(apiRequiresSession(path),false,path);
 for(const name of ['sb-abc-auth-token','sb-abc-auth-token.0'])assert.equal(hasSessionCookie([{name}]),true,name);
 for(const name of ['sb-abc-auth-token-code-verifier','weldoo-site-access'])assert.equal(hasSessionCookie([{name}]),false,name);
 assert.equal(hasSessionCookie([]),false);
});
