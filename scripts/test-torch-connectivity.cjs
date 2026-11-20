/* eslint-disable @typescript-eslint/no-require-imports -- Uses an isolated EventTarget; never changes machine connectivity. */
const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript'),Module=require('node:module');
const m=new Module('connectivity');m._compile(ts.transpileModule(fs.readFileSync('src/lib/connectivity.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,'connectivity');
const events=new EventTarget(),seen=[];let online=false;
const stop=m.exports.subscribeConnectivity(value=>seen.push(value),events,()=>online);
assert.deepEqual(seen,[true]);online=true;events.dispatchEvent(new Event('online'));online=false;events.dispatchEvent(new Event('offline'));assert.deepEqual(seen,[true,false,true]);stop();online=true;events.dispatchEvent(new Event('online'));assert.deepEqual(seen,[true,false,true]);
console.log('PASS initial offline state, reconnect/disconnect events and listener cleanup without network or storage writes.');
