/* eslint-disable @typescript-eslint/no-require-imports -- Isolated clock/calendar checks. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript');
const resolve=Module._resolveFilename;Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?process.cwd()+'/src/'+n.slice(2):n,...a)};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,f);
const {gradeCourseQuiz}=require('../src/lib/academy/quiz.ts');
const questions=[{q:'First',opts:['A','B'],correct:1},{q:'Second',opts:['C','D'],correct:0}];
assert.equal(gradeCourseQuiz(questions,[]),'incomplete');assert.equal(gradeCourseQuiz(questions,[1,undefined]),'incomplete');assert.equal(gradeCourseQuiz(questions,[1,8]),'incomplete');assert.equal(gradeCourseQuiz(questions,[1,-1]),'incomplete');assert.equal(gradeCourseQuiz(questions,[0,0]),'incorrect');assert.equal(gradeCourseQuiz(questions,[1,0]),'correct');assert.equal(gradeCourseQuiz([],[]),'incomplete');
console.log('PASS A12 incomplete/invalid answers, incorrect attempt and successful correction; empty quiz cannot pass');
