/* eslint-disable @typescript-eslint/no-require-imports -- Exercises real feed controls and Like routes without changing community data. */
const assert = require('node:assert/strict'), fs = require('node:fs'), Module = require('node:module'), { test } = require('node:test'), ts = require('typescript');
const root = process.cwd(), resolve = Module._resolveFilename, load = Module._load;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
for (const ext of ['.ts', '.tsx']) require.extensions[ext] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText, filename);
let current; const notifications = [];
Module._load = function (name, ...args) {
  if (name === '@/lib/supabase/server') return { createSupabaseServerClient: async () => current };
  if (name === '@/lib/notifications/events') return { publishNotificationEvent: async data => notifications.push(data) };
  if (name === 'next/navigation') return { useRouter: () => ({ refresh() {} }) };
  return load.call(this, name, ...args);
};
const route = require(root + '/src/app/api/feed/comments/[commentId]/route.ts');
function client({user='owner',author='owner',missing=false,failure=false}={}) {
 const writes=[];return {writes,auth:{getUser:async()=>({data:{user:user?{id:user}:null},error:null})},from(table){assert.equal(table,'comments');let change=null;const q={select(){return q},eq(key,value){assert.equal(key,'id');assert.equal(value,'comment');return q},async maybeSingle(){return{data:missing?null:{id:'comment',author_profile_id:author},error:null}},update(data){change=data;return q},delete(){change='delete';return q},async single(){if(!failure)writes.push(change);return{data:{id:'comment',body:change.body},error:failure?{message:'Controlled failure'}:null}},then(resolve,reject){if(!failure)writes.push(change);return Promise.resolve({error:failure?{message:'Controlled failure'}:null}).then(resolve,reject)}};return q}};
}
const context={params:Promise.resolve({commentId:'comment'})};
function request(body='Edited comment'){const form=new FormData();form.set('body',body);return new Request('http://local',{method:'PATCH',body:form})}
test('only the authenticated author can edit or remove a comment',async()=>{
 for(const options of [{user:null},{author:'other'},{missing:true}])for(const method of ['PATCH','DELETE']){
  current=client(options);const response=await route[method](request(),context);assert.equal(response.status,options.user===null?401:options.missing?404:403);assert.equal(current.writes.length,0);
 }
});
test('own editing and deletion succeed with scoped comment identifiers',async()=>{
 current=client();assert.equal((await route.PATCH(request(' Updated '),context)).status,200);assert.deepEqual(current.writes,[{body:'Updated'}]);
 current=client();assert.equal((await route.DELETE(request(),context)).status,200);assert.deepEqual(current.writes,['delete']);
});
test('empty edits and storage failures never report success',async()=>{
 current=client();assert.equal((await route.PATCH(request('  '),context)).status,400);assert.equal(current.writes.length,0);
 for(const method of ['PATCH','DELETE']){current=client({failure:true});assert.equal((await route[method](request(),context)).status,400);assert.equal(current.writes.length,0)}
});
