/* eslint-disable @typescript-eslint/no-require-imports -- Exercises owned identity/status reads and the real Home card without live data writes. */
const assert = require('node:assert/strict'), fs = require('node:fs'), Module = require('node:module'), { test } = require('node:test'), ts = require('typescript');
const root = process.cwd(), resolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
for(const ext of ['.ts','.tsx']) require.extensions[ext]=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,filename);
let actor={id:'owner'}, kind='professional', active=true, failure=false, calls=[];
const originalLoad=Module._load;
Module._load=function(name,parent,isMain){if(name==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>({auth:{getUser:async()=>({data:{user:actor},error:null})},from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:{profile_type:kind,status:active?'active':'suspended',onboarding_completed:true},error:null})})})}),rpc:async(name,args)=>{calls.push({name,args});return{data:failure?null:'owner',error:failure?{code:'PGRST202'}:null}}})};return originalLoad.call(this,name,parent,isMain)};
const {POST}=require(root+'/src/app/api/profile/experience/route.ts');
const {experienceSchema}=require(root+'/src/lib/profile/experience.ts');
const request=body=>new Request('https://local.example/api/profile/experience',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
const entry={role:'Engineer',company:'Independent company',period:'2020 – Present',description:'First line\nSecond line'};
test('experience validates shape/length and preserves free-form periods, multiline text and order',()=>{
 assert.deepEqual(experienceSchema.parse([entry,{...entry,role:'Second'}]),[entry,{...entry,role:'Second'}]);
 assert.equal(experienceSchema.parse([{...entry,description:' a\r\nb '}])[0].description,'a\nb');
 for(const body of [[{...entry,owner:'other'}],[{...entry,company:null}],[{...entry,role:'a'.repeat(161)}],[{...entry,description:'a'.repeat(4001)}],Array(51).fill(entry),{}])assert.equal(experienceSchema.safeParse(body).success,false);
 assert.deepEqual(experienceSchema.parse([]),[]);
});
test('experience requires active Professional ownership and rollout, then saves only the experience array',async()=>{
 actor=null;assert.equal((await POST(request([entry]))).status,401);actor={id:'owner'};
 for(kind of ['company','training_provider'])assert.equal((await POST(request([entry]))).status,403);kind='professional';
 active=false;assert.equal((await POST(request([entry]))).status,403);active=true;
 process.env.WELDOO_PROFILE_EXPERIENCE_V23_ENABLED='false';assert.equal((await POST(request([entry]))).status,409);assert.equal(calls.length,0);
 process.env.WELDOO_PROFILE_EXPERIENCE_V23_ENABLED='true';assert.equal((await POST(request([{...entry,role:123}]))).status,400);assert.equal(calls.length,0);
 assert.equal((await POST(request([entry]))).status,200);assert.deepEqual(calls.at(-1),{name:'save_profile_experience_v23',args:{entries:[entry]}});
 assert.equal((await POST(request([]))).status,200);failure=true;assert.equal((await POST(request([entry]))).status,503);
});
