/* eslint-disable @typescript-eslint/no-require-imports -- Exercises owned identity/status reads and the real Home card without live data writes. */
const assert = require('node:assert/strict'), fs = require('node:fs'), Module = require('node:module'), { test } = require('node:test'), ts = require('typescript');
const root = process.cwd(), resolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
for(const ext of ['.ts','.tsx']) require.extensions[ext]=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,filename);

const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const {OwnProfileTabs,PublicProfileTabs}=require(root+'/src/components/profile/own-profile-tabs.tsx');
const {parseProfileTabSelection,profileTabHref}=require(root+'/src/lib/profile/tabs.ts');
test('own profile has six exact sections and visited profiles only About/Activity, for each entity URL',()=>{
 for(const baseHref of ['/professionals/owner','/companies/entity','/training-providers/entity']){
  const selection=parseProfileTabSelection({tab:'activity',activityFilter:'comments',activityPage:'2'});
  const own=renderToStaticMarkup(React.createElement(OwnProfileTabs,{baseHref,selection})),other=renderToStaticMarkup(React.createElement(PublicProfileTabs,{baseHref,selection}));
  assert.equal((own.match(/<a /g)||[]).length,6);assert.equal((other.match(/<a /g)||[]).length,2);
  for(const label of ['About','Activity','People','Jobs','Events','Courses'])assert.ok(own.includes('>'+label+'</a>'));
  assert.doesNotMatch(other,/>People<|>Jobs<|>Events<|>Courses<|Products/);assert.match(other,/aria-current="page"/);assert.ok(other.includes(baseHref+'?tab=activity'));
  assert.equal(profileTabHref(baseHref,selection),baseHref+'?tab=activity&activityFilter=comments&activityPage=2');
 }
});
test('malformed or repeated Activity filter/page stays invalid instead of silently selecting another private category',()=>{
 for(const params of [{activityFilter:['saved','posts']},{activityFilter:'invalid'},{activityPage:'-1'},{activityPage:['1']}])assert.equal(parseProfileTabSelection({tab:'activity',...params}).activity.invalid,true);
 assert.equal(parseProfileTabSelection({tab:'activity'}).activity.filter,'posts');
});
