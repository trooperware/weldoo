/* eslint-disable @typescript-eslint/no-require-imports -- Exercises owned identity/status reads and the real Home card without live data writes. */
const assert = require('node:assert/strict'), fs = require('node:fs'), Module = require('node:module'), { test } = require('node:test'), ts = require('typescript');
const root = process.cwd(), resolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
for(const ext of ['.ts','.tsx']) require.extensions[ext]=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,filename);
let actor={id:'owner'}, kind='professional', active=true, failure=false, calls=[];
const originalLoad=Module._load;
Module._load=function(name,parent,isMain){if(name==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>({auth:{getUser:async()=>({data:{user:actor},error:null})},from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:{profile_type:kind,status:active?'active':'suspended',onboarding_completed:true},error:null})})})}),rpc:async(name,args)=>{calls.push({name,args});return{data:failure?null:'owner',error:failure?{code:'PGRST202'}:null}}})};return originalLoad.call(this,name,parent,isMain)};
const {POST}=require(root+'/src/app/api/profile/education/route.ts');
const {educationSchema}=require(root+'/src/lib/profile/education.ts');
const request=body=>new Request('https://local.example/api/profile/education',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
const entry={degree:'Diploma',institution:'Independent institution',period:'2020 – Present'};
test('education validates shape/length and preserves free-form periods and institution names and order',()=>{
 assert.deepEqual(educationSchema.parse([entry,{...entry,degree:'Second'}]),[entry,{...entry,degree:'Second'}]);
 for(const body of [[{...entry,owner:'other'}],[{...entry,institution:null}],[{...entry,degree:'a'.repeat(161)}],[{...entry,institution:'a'.repeat(161)}],Array(51).fill(entry),{}])assert.equal(educationSchema.safeParse(body).success,false);
 assert.deepEqual(educationSchema.parse([]),[]);
});
test('education requires active Professional ownership and rollout, then saves only the education array',async()=>{
 actor=null;assert.equal((await POST(request([entry]))).status,401);actor={id:'owner'};
 for(kind of ['company','training_provider'])assert.equal((await POST(request([entry]))).status,403);kind='professional';
 active=false;assert.equal((await POST(request([entry]))).status,403);active=true;
 process.env.WELDOO_PROFILE_EDUCATION_V23_ENABLED='false';assert.equal((await POST(request([entry]))).status,409);assert.equal(calls.length,0);
 process.env.WELDOO_PROFILE_EDUCATION_V23_ENABLED='true';assert.equal((await POST(request([{...entry,degree:123}]))).status,400);assert.equal(calls.length,0);
 assert.equal((await POST(request([entry]))).status,200);assert.deepEqual(calls.at(-1),{name:'save_profile_education_v23',args:{entries:[entry]}});
 assert.equal((await POST(request([]))).status,200);failure=true;assert.equal((await POST(request([entry]))).status,503);
});
