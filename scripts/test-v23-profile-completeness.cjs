/* eslint-disable @typescript-eslint/no-require-imports -- Exercises owned identity/status reads and the real Home card without live data writes. */
const assert = require('node:assert/strict'), fs = require('node:fs'), Module = require('node:module'), { test } = require('node:test'), ts = require('typescript');
const root = process.cwd(), resolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
for(const ext of ['.ts','.tsx']) require.extensions[ext]=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,filename);

const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const {professionalCompleteness}=require(root+'/src/lib/profile/completeness.ts');
const {ProfileOwnerSidebarContent}=require(root+'/src/components/profile/profile-owner-sidebar.tsx');
test('completion follows saved photo, experience, education and declared status, without hard-coded completed steps',()=>{
 assert.deepEqual(professionalCompleteness({currentStatus:'none'}),{photo:false,experience:false,certifications:false,availability:false});
 assert.deepEqual(professionalCompleteness({avatarUrl:'/saved.webp',bio:'Saved About',certifications:['IWE'],currentStatus:'open_to_work'}),{photo:true,experience:true,certifications:true,availability:true});
 assert.deepEqual(professionalCompleteness({experience:[{role:'Engineer',description:''}],education:[{degree:'Diploma'}],currentStatus:'hiring'}),{photo:false,experience:true,certifications:true,availability:true});
 assert.equal(professionalCompleteness({bio:' ',education:[{degree:' '}],certifications:[''],currentStatus:'none'}).certifications,false);
});
test('sidebar preserves four steps with no invented actions; unavailable analytics remain unknown and real zero connections stays zero',()=>{
 const completeness=professionalCompleteness({currentStatus:'none'});
 for(const connections of [null,0,4]){
  const html=renderToStaticMarkup(React.createElement(ProfileOwnerSidebarContent,{connections,completeness}));
  assert.match(html,/Profile views/);assert.match(html,/Search appearances/);assert.match(html,/Post views/);
  assert.match(html,/Complete your profile/);assert.equal((html.match(/Not completed/g)||[]).length,4);assert.doesNotMatch(html,/<button|<a |248|1.2k|3.4k/);
  assert.ok(html.includes('<dd class="text-sm font-bold text-weldoo-ink">'+(connections===null?'—':connections)+'</dd>'));
 }
});
