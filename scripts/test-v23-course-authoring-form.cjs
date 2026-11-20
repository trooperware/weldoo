/* eslint-disable @typescript-eslint/no-require-imports -- Isolated clock/calendar checks. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript');
const resolve=Module._resolveFilename;Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?process.cwd()+'/src/'+n.slice(2):n,...a)};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,f);
const {courseSaveSchema,courseSavePayload}=require('../src/lib/academy/course-authoring.ts');
const {emptyCourseDraft}=require('../src/lib/academy/course-form.ts');
const {readCourseEdit}=require('../src/lib/academy/course-authoring-read.ts');
const id='a2500000-0000-4000-8000-000000000001';
for(const type of ['online_course','webinar','in_person_course']){
 const form={...emptyCourseDraft('School',type),title:'Course',description:'Description',startDate:'2026-11-01',endDate:'2026-11-02',capacity:'20',location:'Training centre',city:'Barcelona',country:'ES',registrationUrl:'https://example.org/register'};
 const input=courseSaveSchema.parse({id,updatedAt:null,type,status:'published',form,chapters:[]}),payload=courseSavePayload(input);
 assert.equal(payload.metadata.type,type);assert.equal(payload.metadata.capacity,type==='in_person_course'?20:null);
 const restored=readCourseEdit({id,type,updated_at:'2026-10-24T13:00:00Z'},payload.authoring,payload.chapters,'School');assert.deepEqual(restored.form,input.form);
 if(type!=='online_course'){assert.throws(()=>courseSavePayload({...input,form:{...form,startDate:'2026-02-30'}}));assert.throws(()=>courseSavePayload({...input,form:{...form,startDate:''}}));}
 if(type==='in_person_course'){assert.throws(()=>courseSavePayload({...input,form:{...form,capacity:'-2'}}));assert.throws(()=>courseSavePayload({...input,form:{...form,registrationUrl:'javascript:alert(1)'}}));}
}
const draft=courseSaveSchema.parse({id,updatedAt:null,type:'online_course',status:'draft',form:emptyCourseDraft('School','online_course'),chapters:[{id:'chapter',title:'',lessons:[{id:'lesson',title:'',type:'reading',blocks:[{type:'text',text:'<h1>Keep</h1><script>bad()</script>'},{type:'quiz',questions:[{q:'',opts:['',''],correct:0}]}]}]}]});
assert.equal(courseSavePayload(draft).metadata.title,'Untitled course');assert.doesNotMatch(JSON.stringify(courseSavePayload(draft).chapters),/script|bad/);assert.throws(()=>courseSavePayload({...draft,status:'published'}));
console.log('PASS A27 all modalities, authoring round trip, partial drafts, unsafe HTML/URLs, invalid dates/capacity and publication validation');
