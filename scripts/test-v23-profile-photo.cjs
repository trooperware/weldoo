/* eslint-disable @typescript-eslint/no-require-imports -- Real publishing route with an isolated database double; no community posts created. */
const assert = require('node:assert/strict'), fs = require('node:fs'), Module = require('node:module'), { test } = require('node:test'), ts = require('typescript');
const root = process.cwd(), resolve = Module._resolveFilename, load = Module._load;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
for (const ext of ['.ts', '.tsx']) require.extensions[ext] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText, filename);
let current;
Module._load = function (name, ...args) { return name === '@/lib/supabase/server' ? { createSupabaseServerClient: async () => current } : load.call(this, name, ...args); };
const sharp = require('sharp');
const { POST } = require(root + '/src/app/api/profile/photo/route.ts');
function client({user='11000000-0000-4000-8000-000000000001',role='professional',active=true,uploadError=false,rpcError=null,rpcThrows=false}={}) {
 const uploads=[],removals=[],saves=[];
 return{uploads,removals,saves,auth:{getUser:async()=>({data:{user:user?{id:user}:null},error:null})},from(table){assert.equal(table,'profiles');return{select(){return this},eq(key,value){assert.equal(key,'id');assert.equal(value,user);return this},async maybeSingle(){return{data:{profile_type:role,status:active?'active':'suspended',onboarding_completed:true},error:null}}}},storage:{from(bucket){assert.equal(bucket,'avatars');return{async upload(path,buffer,options){uploads.push({path,buffer,options});return{error:uploadError?{message:'Controlled upload error'}:null}},getPublicUrl(path){return{data:{publicUrl:'https://local.example/storage/v1/object/public/avatars/'+path}}},async remove(paths){removals.push(...paths);return{error:null}}}}},async rpc(name,args){assert.equal(name,'save_profile_photo_v23');saves.push(args);if(rpcThrows)throw Error('Uncertain network');return{data:user,error:rpcError}}};
}
async function request({invalid=false,size=0}={}){const image=invalid?Buffer.from('not an image'):await sharp({create:{width:3,height:2,channels:3,background:'#5558e8'}}).png().toBuffer();const body=new FormData();body.set('photo',new File([size?Buffer.alloc(size):image],'review.png',{type:'image/png'}));return new Request('http://local',{method:'POST',body})}
test('disabled rollout, guests and inactive profiles cannot upload',async()=>{
 process.env.WELDOO_PROFILE_PHOTO_V23_ENABLED='false';current=client();assert.equal((await POST(await request())).status,409);assert.equal(current.uploads.length,0);
 process.env.WELDOO_PROFILE_PHOTO_V23_ENABLED='true';for(const [options,status]of[[{user:null},401],[{active:false},403]]){current=client(options);assert.equal((await POST(await request())).status,status);assert.equal(current.uploads.length,0)}
});
test('three roles upload a re-encoded owned WebP and use only the atomic photo operation',async()=>{
 process.env.WELDOO_PROFILE_PHOTO_V23_ENABLED='true';
 for(const role of ['professional','company','training_provider']){current=client({role});assert.equal((await POST(await request())).status,200);assert.equal(current.uploads.length,1);const upload=current.uploads[0];assert.match(upload.path,/^11000000-0000-4000-8000-000000000001\/[a-f0-9-]+[.]webp$/);assert.equal(upload.options.upsert,false);assert.equal((await sharp(upload.buffer).metadata()).format,'webp');assert.equal(current.saves.length,1)}
});
test('invalid content and files above 5 MB are rejected before upload',async()=>{
 current=client();for(const options of [{invalid:true},{size:5*1024*1024+1}])assert.equal((await POST(await request(options))).status,400);assert.equal(current.uploads.length,0);
});
test('upload failure never changes identity; known atomic failure cleans only the new object',async()=>{
 current=client({uploadError:true});assert.equal((await POST(await request())).status,503);assert.equal(current.saves.length,0);
 current=client({rpcError:{code:'PGRST202'}});assert.equal((await POST(await request())).status,503);assert.deepEqual(current.removals,[current.uploads[0].path]);
});

test('uncertain save never deletes an image that the database may already reference',async()=>{
 current=client({rpcThrows:true});assert.equal((await POST(await request())).status,503);assert.equal(current.removals.length,0);
});
