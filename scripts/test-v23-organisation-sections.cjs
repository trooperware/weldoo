/* eslint-disable @typescript-eslint/no-require-imports -- Mocked API boundary exercises real schemas without remote writes. */
const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),{test}=require('node:test'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename;
Module._resolveFilename=function(name,...args){return resolve.call(this,name.startsWith('@/')?root+'/src/'+name.slice(2):name,...args);};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,filename);
let actor={id:'owner'},failure=false,network=false,calls=[];const load=Module._load;
Module._load=function(name,parent,isMain){if(name==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>({auth:{getUser:async()=>({data:{user:actor}})},rpc:async(name,args)=>{calls.push({name,args});if(network)throw Error('offline');return{error:failure?{code:'42501'}:null};}})};return load.call(this,name,parent,isMain);};
const {POST}=require(root+'/src/app/api/profile/organisation-section/route.ts');
const fields={name:' Organisation ',sector:'Welding',location:'Barcelona',website:'https://example.org',description:'About'};
const request=(body,origin='https://local.example')=>new Request('https://local.example/api/profile/organisation-section',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
test('rollout, origin, strict field validation and authentication prevent writes',async()=>{
 const header={section:'header',payload:{...fields,businessTypes:['service_provider']}};
 process.env.WELDOO_ORGANISATION_SECTIONS_V23_ENABLED='false';assert.equal((await POST(request(header))).status,409);
 process.env.WELDOO_ORGANISATION_SECTIONS_V23_ENABLED='true';assert.equal((await POST(request(header,'https://evil.org'))).status,403);
 for(const payload of [{...fields,businessTypes:['invalid']},{...fields,businessTypes:['service_provider','service_provider']},{...fields,businessTypes:[],owner:'other'},{...fields,businessTypes:[],website:'javascript:alert(1)'},{...fields,businessTypes:[],website:'https://user:password@example.org'},{...fields,businessTypes:[],name:'a'}])assert.equal((await POST(request({section:'header',payload}))).status,400);
 assert.equal((await POST(request({section:'about',payload:{...fields,businessTypes:[]}}))).status,400);
 actor=null;assert.equal((await POST(request(header))).status,401);actor={id:'owner'};assert.equal(calls.length,0);
});
test('header and About persist only exact fields through owned RPC and failures retain failure status',async()=>{
 for(const section of ['header','about']){
  const payload=section==='header'?{...fields,businessTypes:[]}:fields;
  const response=await POST(request({section,payload}));assert.equal(response.status,200);assert.equal(response.headers.get('Cache-Control'),'no-store');
  assert.deepEqual(calls.at(-1),{name:'save_organisation_section_v23',args:{section,payload:{...payload,name:'Organisation'}}});
 }
 failure=true;assert.equal((await POST(request({section:'about',payload:fields}))).status,400);failure=false;
 network=true;assert.equal((await POST(request({section:'about',payload:fields}))).status,503);
});
