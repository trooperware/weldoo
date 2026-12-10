/* eslint-disable @typescript-eslint/no-require-imports -- Load application TypeScript in the standalone regression suite. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),Module=require('node:module'),ts=require('typescript');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(name,...args){
  return resolve.call(this,name.startsWith('@/') ? process.cwd()+'/src/'+name.slice(2) : name,...args);
};
require.extensions['.ts']=(module,file)=>module._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}
}).outputText,file);
const {matchLevel,calculateMatch,readJobMatches}=require('../src/lib/jobs/matching.ts');
const levels=['Can’t evaluate','Low Match','Good Match','Strong Match','Excellent Match'];
for(const [score,level] of [[0,0],[19,0],[20,1],[59,1],[60,2],[74,2],[75,3],[89,3],[90,4],[100,4]])assert.equal(matchLevel(score),levels[level]);
const candidate={professional_roles:['welder'],years_experience:10,languages:['English'],materials:['Steel'],welding_processes:[],positions:[],skill_declarations:[]};
const job={professional_roles:['welder'],materials:['Steel'],welding_processes:[],required_languages:null,minimum_years:null,ideal_years:null};
assert.equal(calculateMatch(candidate,job).total,100);
for (const missing of [{years_experience:null},{languages:[]},{years_experience:null,languages:[]}]) {
  const match=calculateMatch({...candidate,...missing},job);
  assert.equal(match.level,'Can’t evaluate');
  assert.equal(match.total,0);
}
assert.ok(calculateMatch({...candidate,years_experience:0},job).total>0);
assert.equal(calculateMatch(candidate,{...job,professional_roles:[]}).total,0);
assert.deepEqual(calculateMatch({...candidate,years_experience:5},{...job,minimum_years:5,ideal_years:6,required_languages:['English','French']}),{total:85,skills:60,experience:18,languages:8,level:'Strong Match'});
assert.equal(calculateMatch(candidate,{...job,professional_roles:['inspector']}).total,40);
assert.equal(calculateMatch(candidate,{...job,materials:[]}).total,85);
Promise.all(['company','training_provider'].map(async profileType=>assert.equal((await readJobMatches(null,{profileType,profileId:'fixture'},['fixture'])).size,0))).then(()=>console.log('PASS all five match levels, boundaries, breakdown, legacy requirements and role visibility'));
