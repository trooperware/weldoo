/* eslint-disable @typescript-eslint/no-require-imports -- Exercises owned identity/status reads and the real Home card without live data writes. */
const assert = require('node:assert/strict'), fs = require('node:fs'), Module = require('node:module'), { test } = require('node:test'), ts = require('typescript');
const root = process.cwd(), resolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
for(const ext of ['.ts','.tsx']) require.extensions[ext]=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,filename);
const {changeSkillDeclaration,mergeSavedSkills}=require(root+'/src/lib/profile/skills.ts');
const {suggestedSkillGroups}=require(root+'/src/lib/constants/profile-skills.ts');
test('new certification selection also declares the skill; clearing a skill removes its certification',()=>{
 const selected=changeSkillDeclaration([],'welder_type','TIG Welder (GTAW)','certification',true);assert.deepEqual(selected,[{group:'welder_type',value:'TIG Welder (GTAW)',skill:true,certification:true}]);
 assert.deepEqual(changeSkillDeclaration(selected,'welder_type','TIG Welder (GTAW)','skill',false),[]);
 const retained=changeSkillDeclaration(selected,'welder_type','TIG Welder (GTAW)','certification',false);assert.equal(retained[0].skill,true);assert.equal(retained[0].certification,false);
});
test('reading or changing another row preserves legacy certification-only declarations exactly',()=>{
 const old={group:'inspection_method',value:'UT',skill:false,certification:true};
 const merged=mergeSavedSkills([old],{});assert.deepEqual(merged,[old]);
 const result=changeSkillDeclaration(merged,'material','Carbon steel','skill',true);assert.deepEqual(result.find(item=>item.value==='UT'),old);assert.deepEqual(merged,[old]);
});
test('professional roles activate only their prototype groups and do not invent a default process block',()=>{
 assert.deepEqual(suggestedSkillGroups([]),[]);assert.deepEqual(suggestedSkillGroups(['human_resources']),[]);
 assert.deepEqual(new Set(suggestedSkillGroups(['welder'])),new Set(['welder_type','welding_position','material']));
 assert.deepEqual(suggestedSkillGroups(['welding_inspector']),['inspection_method']);
});

test('v23 position and catalogue labels preserve the canonical saved values',()=>{
 const {skillDisplayLabel,WELDING_POSITION_DISPLAY,SKILL_CATALOG}=require(root+'/src/lib/constants/profile-skills.ts');
 assert.equal(Object.keys(WELDING_POSITION_DISPLAY).length,20);assert.equal(skillDisplayLabel('welding_position','PA — Flat butt weld',true),'PA — Flat butt weld position (ASME: 1G)');
 assert.equal(skillDisplayLabel('material','Aluminium'),'Aluminum');assert.ok(SKILL_CATALOG.material.values.includes('Aluminium'));assert.equal(skillDisplayLabel('material','Legacy custom value'),'Legacy custom value');
});
