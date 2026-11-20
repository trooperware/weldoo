/* eslint-disable @typescript-eslint/no-require-imports -- Actual job presentation/validation helpers; no network. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript'),root=process.cwd(),resolve=Module._resolveFilename;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,f);
const {formatJobSalary,jobExternalUrl,jobReturnHref}=require(root+'/src/lib/jobs/presentation.ts');
const sample={salary_visible:true,salary_min:0,salary_max:null,salary_currency:'EUR'};
assert.equal(formatJobSalary(sample),'From €0');assert.equal(formatJobSalary({...sample,salary_visible:false}),null);assert.equal(formatJobSalary({...sample,salary_min:null}),null);assert.equal(formatJobSalary({...sample,salary_currency:'invalid'}),'From 0 · Currency not specified');
for(const url of ['javascript:alert(1)','data:text/html,x','https://user:pw@example.test','broken'])assert.equal(jobExternalUrl(url),null);assert.equal(jobExternalUrl('https://example.test/apply'),'https://example.test/apply');
for(const path of ['https://evil.test','//evil.test','/messages','/jobs/abc','/jobs?'+ 'x'.repeat(2050)])assert.equal(jobReturnHref(path),'/jobs');const result=new URL(jobReturnHref('/jobs?process=TIG&material=Steel&page=2&q=a%26b'),'https://local');assert.equal(result.pathname,'/jobs');assert.equal(result.searchParams.get('q'),'a&b');assert.equal(result.searchParams.get('page'),'2');assert.equal(result.searchParams.get('process'),'TIG');
const {jobFormSchema}=require(root+'/src/lib/validators/job.ts');const base={title:'A welding role',description:'A complete description for a real welding job.',applicationMode:'external',status:'draft'};
for(const url of ['javascript:alert(1)','https://user:pw@example.test'])assert.equal(jobFormSchema.safeParse({...base,externalApplyUrl:url}).success,false);
assert.equal(jobFormSchema.safeParse({...base,externalApplyUrl:'https://example.test/apply'}).success,true);
console.log('PASS J03 salary visibility/zero/currency recovery, safe external URLs, preserved bounded Jobs return context and write validation');
const {jobTechnicalGroups,jobTags,companyJobsReturn,companyJobId,companyJobHref}=require(root+'/src/lib/jobs/presentation.ts');
const technical={skills:['Assembly','TIG'],tools:['Wrench'],welding_processes:['TIG',' TIG ',''],materials:['Steel'],required_certifications:[]};
assert.deepEqual(jobTechnicalGroups(technical).map(x=>[x.label,x.values]),[['Welding processes',['TIG']],['Materials',['Steel']],['Skills',['Assembly','TIG']],['Tools',['Wrench']]]);
assert.deepEqual(jobTags(technical),['TIG','Steel','Assembly','Wrench']);assert.deepEqual(jobTechnicalGroups({...technical,skills:[],tools:[],welding_processes:[],materials:[]}),[]);
const own='/companies/22000000-0000-4000-8000-000000000002',jobId='33000000-0000-4000-8000-000000000001';
assert.equal(companyJobId(jobId),jobId);for(const id of ['bad',[jobId],undefined,'33000000-0000-4000-0000-000000000001'])assert.equal(companyJobId(id),null);
for(const path of ['https://evil.test'+own+'?tab=jobs','//evil.test'+own+'?tab=jobs','/companies/other?tab=jobs',own+'?tab=events','/company/jobs?tab=jobs'])assert.equal(companyJobsReturn(path,own),null);
const back=companyJobsReturn(own+'?tab=jobs&createdJobsPage=2&savedJobsPage=3&next=https://evil.test',own);assert.equal(back,own+'?tab=jobs&createdJobsPage=2&savedJobsPage=3');assert.equal(companyJobsReturn(own+'?tab=jobs',null),null);
const manage=new URL(companyJobHref(jobId,back),'https://local');assert.equal(manage.searchParams.get('job'),jobId);assert.equal(manage.searchParams.get('returnTo'),back);
console.log('PASS J05 independent explicit technical groups without inferred certification, complete card tags, exact job IDs and own-profile bounded return context');

assert.equal(companyJobsReturn('/jobs?salary=25to35&page=2','/companies/own'),'/jobs?page=2'); // Salary flag is off in this legacy-mode test.
assert.equal(companyJobsReturn('/jobs?role=welder&redirect=https://evil.test',null),'/jobs');
console.log('PASS J09 bounded board return and legacy flag compatibility');
