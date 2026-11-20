/* eslint-disable @typescript-eslint/no-require-imports -- Real publishing route with an isolated database double; no community posts created. */
const assert = require('node:assert/strict'), fs = require('node:fs'), Module = require('node:module'), { test } = require('node:test'), ts = require('typescript');
const root = process.cwd(), resolve = Module._resolveFilename, load = Module._load;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
for (const ext of ['.ts', '.tsx']) require.extensions[ext] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText, filename);
let current;
Module._load = function (name, ...args) { return name === '@/lib/supabase/server' ? { createSupabaseServerClient: async () => current } : load.call(this, name, ...args); };
const sharp=require('sharp');
const {POST}=require(root+'/src/app/api/profile/cover/route.ts');
const {profileCoverColumns,savedCoverPosition}=require(root+'/src/lib/profile/cover.ts');
const owner='11000000-0000-4000-8000-000000000001',existing='https://local.example/storage/v1/object/public/covers/'+owner+'/existing.webp';
function client({user=owner,role='professional',active=true,currentUrl=existing,rpcError=null,rpcThrows=false}={}){
 const uploads=[],removals=[],saves=[];return{uploads,removals,saves,auth:{getUser:async()=>({data:{user:user?{id:user}:null},error:null})},from(table){assert.ok(['profiles','companies','training_providers'].includes(table));return{select(){return this},eq(key,value){assert.equal(key,table==='profiles'?'id':'owner_profile_id');assert.equal(value,user);return this},async maybeSingle(){return{data:table==='profiles'?{profile_type:role,status:active?'active':'suspended',onboarding_completed:true,cover_url:currentUrl}:{cover_url:currentUrl},error:null}}}},storage:{from(bucket){assert.equal(bucket,'covers');return{async upload(path,buffer){uploads.push({path,buffer});return{error:null}},getPublicUrl(path){return{data:{publicUrl:'https://local.example/storage/v1/object/public/covers/'+path}}},async remove(paths){removals.push(...paths);return{error:null}}}}},async rpc(name,args){assert.equal(name,'save_profile_cover_v23');saves.push(args);if(rpcThrows)throw Error('Uncertain');return{data:user,error:rpcError}}};
}
async function request({upload=false,remove=false,x=23.5,y=78,invalid=false}={}){
 const form=new FormData();form.set('x',String(x));form.set('y',String(y));if(remove)form.set('remove','true');
 if(upload){const bytes=invalid?Buffer.from('invalid'):await sharp({create:{width:3,height:2,channels:3,background:'#5558e8'}}).png().toBuffer();form.set('cover',new File([bytes],'review.png',{type:'image/png'}))}
 return new Request('http://local',{method:'POST',body:form});
}
test('rollout keeps old schemas readable and rejects saving without storage side effects',async()=>{
 process.env.WELDOO_PROFILE_COVER_V23_ENABLED='false';assert.equal(profileCoverColumns('cover_url'),'cover_url');assert.deepEqual(savedCoverPosition(),{x:50,y:50});current=client();assert.equal((await POST(await request())).status,409);assert.equal(current.uploads.length,0);
 process.env.WELDOO_PROFILE_COVER_V23_ENABLED='true';assert.match(profileCoverColumns('cover_url'),/cover_position_x/);
 for(const [options,status]of[[{user:null},401],[{active:false},403]]){current=client(options);assert.equal((await POST(await request())).status,status);assert.equal(current.saves.length,0)}
});
test('reposition and removal preserve other media and do not upload for three roles',async()=>{
 for(const role of ['professional','company','training_provider']){current=client({role});assert.equal((await POST(await request())).status,200);assert.deepEqual(current.saves[0],{image_url:existing,position_x:23.5,position_y:78});assert.equal(current.uploads.length,0);assert.equal((await POST(await request({remove:true}))).status,200);assert.deepEqual(current.saves[1],{image_url:null,position_x:50,position_y:50})}
});
test('new covers are re-encoded to owned WebP paths; invalid content and positions never save',async()=>{
 current=client({currentUrl:null});assert.equal((await POST(await request({upload:true}))).status,200);assert.match(current.uploads[0].path,/^11000000-0000-4000-8000-000000000001\/[a-f0-9-]+[.]webp$/);assert.equal((await sharp(current.uploads[0].buffer).metadata()).format,'webp');
 for(const options of [{upload:true,invalid:true},{x:101},{y:-1}]){current=client();assert.equal((await POST(await request(options))).status,400);assert.equal(current.saves.length,0)}
});
test('known save errors clean only new uploads; uncertain results never delete potentially saved objects',async()=>{
 current=client({rpcError:{code:'PGRST202'}});assert.equal((await POST(await request({upload:true}))).status,503);assert.deepEqual(current.removals,[current.uploads[0].path]);
 current=client({rpcThrows:true});assert.equal((await POST(await request({upload:true}))).status,503);assert.equal(current.removals.length,0);
});
