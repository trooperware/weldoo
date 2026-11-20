/* eslint-disable @typescript-eslint/no-require-imports */
const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {readWithVerifiedUser}=require('../src/lib/auth/verified-read.ts');
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve}};
const client=(id,getUser)=>({auth:{getClaims:async()=>id?{data:{claims:{sub:id}}}:{error:new Error('invalid')},getUser}});
test('independent data starts before live verification finishes, but is not released early',async()=>{const auth=deferred(),read=deferred();let started=false,settled=false;const p=readWithVerifiedUser(client('a',()=>auth.promise),async id=>{assert.equal(id,'a');started=true;return read.promise}).then(r=>{settled=true;return r});await new Promise(setImmediate);assert(started);read.resolve('private data');await new Promise(setImmediate);assert(!settled);auth.resolve({data:{user:{id:'a'}}});assert.equal((await p).data,'private data');});
test('revoked user or subject mismatch discards data and errors',async()=>{for(const user of [null,{id:'b'}]){const result=await readWithVerifiedUser(client('a',async()=>({data:{user}})),async()=>{throw new Error('private database detail')});assert.equal(result,null);}});
test('invalid signed claims never trigger a data read',async()=>{let read=false;assert.equal(await readWithVerifiedUser(client(null,async()=>{throw Error('unexpected')}),async()=>{read=true}),null);assert.equal(read,false);});
test('authorized database failures are preserved',async()=>{const error=new Error('database failure');await assert.rejects(readWithVerifiedUser(client('a',async()=>({data:{user:{id:'a'}}})),async()=>{throw error}),e=>e===error);});
