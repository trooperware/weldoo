/* eslint-disable @typescript-eslint/no-require-imports -- Real directory API, session and query with controlled reads. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript'),root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
const fixture=require('./test-support/network-directory-client.cjs');let actor=fixture.owner,authError=false;
Module._load=function(n,...a){if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>({...fixture.client(),auth:{getUser:async()=>({data:{user:actor?{id:actor}:null},error:authError===true?{}:authError||null})}})};return load.call(this,n,...a)};
(async()=>{
 const {GET}=require(root+'/src/app/api/network/route.ts'),get=query=>GET(new Request('https://local.example/api/network?'+query));
 const pages=[];for(const page of [1,2,3]){const response=await get('page='+page);assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'private, no-store');pages.push(await response.json());}
 assert.deepEqual(pages.map(p=>p.items.length),[12,12,10]);assert.equal(new Set(pages.flatMap(p=>p.items.map(i=>i.type+':'+i.id))).size,34);assert.ok(pages.flatMap(p=>p.items).every(i=>i.targetProfileId!==actor));
 const company=await (await get('type=company')).json();assert.ok(company.items.every(i=>i.type==='company'));
 const spoofed=await (await get('currentProfileId='+fixture.id(2)+'&page=1')).json();assert.ok(spoofed.items.every(i=>i.targetProfileId!==actor));
 for(const query of ['page=0','page=10001','page=2&page=3','q=one&q=two','businessType=invalid'])assert.equal((await get(query)).status,400);
 fixture.setFailure('companies');assert.equal((await get('page=2')).status,503);fixture.setFailure(null);
 authError=true;assert.equal((await get('page=1')).status,503);authError=false;actor=null;
 const guest=await (await get('page=1')).json();assert.ok(guest.items.every(i=>!i.canConnect));assert.equal(guest.totalCount,35);
 authError=new (require('@supabase/supabase-js').AuthSessionMissingError)();
 const missing=await get('page=2');assert.equal(missing.status,200);assert.ok((await missing.json()).items.every(i=>!i.canConnect));
 console.log('PASS directory API: stable 12/12/10 pages, no duplicate/own entries, filters, session-derived actor, guest controls, private cache, invalid parameters, independent failures.');
})().catch(e=>{console.error(e);process.exitCode=1});
