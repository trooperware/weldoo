/* eslint-disable @typescript-eslint/no-require-imports -- Exercises owned identity/status reads and the real Home card without live data writes. */
const assert = require('node:assert/strict'), fs = require('node:fs'), Module = require('node:module'), { test } = require('node:test'), ts = require('typescript');
const root = process.cwd(), resolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
for(const ext of ['.ts','.tsx']) require.extensions[ext]=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,filename);
let actor={id:'owner'}, kind='professional', active=true, failure=false, calls=[];
const originalLoad=Module._load;
Module._load=function(name,parent,isMain){if(name==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>({auth:{getUser:async()=>({data:{user:actor},error:null})},from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:{profile_type:kind,status:active?'active':'suspended',onboarding_completed:true},error:null})})})}),rpc:async(name,args)=>{calls.push({name,args});return{data:failure?null:'owner',error:failure?{code:'PGRST202'}:null}}})};return originalLoad.call(this,name,parent,isMain)};
const {POST}=require(root+'/src/app/api/profile/status/route.ts');
const request=body=>new Request('https://local.example/api/profile/status',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
test('status changes require auth, active owner, valid role-specific values and enabled rollout',async()=>{
 actor=null;assert.equal((await POST(request({status:'hiring'}))).status,401);actor={id:'owner'};
 active=false;assert.equal((await POST(request({status:'hiring'}))).status,403);active=true;
 process.env.WELDOO_PROFILE_STATUS_V23_ENABLED='false';assert.equal((await POST(request({status:'hiring'}))).status,409);assert.equal(calls.length,0);
 process.env.WELDOO_PROFILE_STATUS_V23_ENABLED='true';
 for(const invalid of [{status:'invalid'},{status:'hiring',owner:'other'},{}])assert.equal((await POST(request(invalid))).status,400);
 for(kind of ['company','training_provider'])assert.equal((await POST(request({status:'open_to_work'}))).status,400);
 assert.equal(calls.length,0);
});
test('three profile types save only the selected status through the owned RPC; failures remain failures',async()=>{
 for(kind of ['professional','company','training_provider']){const response=await POST(request({status:'hiring'}));assert.equal(response.status,200);assert.deepEqual(calls.at(-1),{name:'save_profile_status_v23',args:{selected_status:'hiring'}})}
 failure=true;assert.equal((await POST(request({status:'none'}))).status,503);
});
