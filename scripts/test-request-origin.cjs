/* eslint-disable @typescript-eslint/no-require-imports */
const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict');
const compiled=ts.transpileModule(fs.readFileSync('src/lib/request-origin.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
const moduleValue={exports:{}};new Function('exports','module',compiled)(moduleValue.exports,moduleValue);
const {isSameOrigin}=moduleValue.exports;
const req=(origin,host,url='http://localhost:3207/api/test',extra={})=>new Request(url,{headers:{...(origin===undefined?{}:{Origin:origin}),...(host?{Host:host}:{}),...extra}});
assert.equal(isSameOrigin(req('http://127.0.0.1:3207','127.0.0.1:3207')),true);
assert.equal(isSameOrigin(req('http://localhost:3207','127.0.0.1:3207')),false);
assert.equal(isSameOrigin(req('http://127.0.0.1:9999','127.0.0.1:3207')),false);
assert.equal(isSameOrigin(req('https://weldoo.vercel.app','weldoo.vercel.app','https://weldoo.vercel.app/api/test')),true);
assert.equal(isSameOrigin(req('https://foreign.test','weldoo.vercel.app','https://weldoo.vercel.app/api/test',{'x-forwarded-host':'foreign.test'})),false);
assert.equal(isSameOrigin(req('http://localhost:3207',undefined)),true);
for(const origin of [undefined,'null','http://foreign.test'])assert.equal(isSameOrigin(req(origin,'127.0.0.1:3207')),false);
for(const host of ['127.0.0.1:3207/','x@127.0.0.1:3207','127.0.0.1:3207,foreign.test','127.0.0.1:3207\\'])assert.equal(isSameOrigin(req('http://127.0.0.1:3207',host)),false);
console.log('PASS same-origin local normalization; HTTPS production; reject foreign, missing/null, mismatched ports, forwarded host and malformed authority.');
