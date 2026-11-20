/* eslint-disable @typescript-eslint/no-require-imports -- Actual bounded owner queries with temporary PostgreSQL and RLS. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript'),root=process.cwd(),resolve=Module._resolveFilename;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,f);
(async()=>{const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb(),{db,ids}=r;try{
 for(const name of ['0009_jobs_structured_fields.sql','0030_jobs_management_access.sql','0031_jobs_management_pagination.sql'])await db.exec(fs.readFileSync('src/db/migrations/'+name,'utf8'));
 await db.query(`insert into public.jobs(id,company_id,created_by_profile_id,title,description,status,created_at) select ('bb000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,$1,$2,'Pagination job '||n,'A full local job description used for management pagination.','draft','2026-10-18T00:00:00Z' from generate_series(1,51)n`,[ids.companyEntity,ids.company]);
 await db.query(`insert into public.job_applications(job_id,applicant_profile_id,message,created_at) select id,$1,'A genuine test application message.','2026-10-18T00:00:00Z' from public.jobs where id::text like 'bb000000-%'`,[ids.professional]);
 const {getCompanyJobs,getOwnedJobForManagement,companyJobsPage}=require(root+'/src/lib/jobs/company-management.ts'),{getCompanyJobApplications}=require(root+'/src/lib/jobs/applications.ts');
 for(const bad of ['0','-1','2.5','10000','x',['2'],undefined])assert.equal(companyJobsPage(bad),1);assert.equal(companyJobsPage('9999'),9999);
 const client=r.client(ids.company),pages=[];for(let page=1;page<=3;page++){const result=await getCompanyJobs(client,ids.companyEntity,page);assert.ok(result.items.length<=20);assert.equal(result.hasMore,page<3);pages.push(result.items)}
 const all=pages.flat();assert.equal(new Set(all.map(x=>x.id)).size,all.length);assert.equal(all.filter(x=>x.id.startsWith('bb000000')).length,51);
 const offPage=pages[2][0];assert.ok(!pages[0].some(x=>x.id===offPage.id));assert.equal((await getOwnedJobForManagement(client,ids.companyEntity,offPage.id)).id,offPage.id);
 assert.equal(await getOwnedJobForManagement(client,'22000000-0000-4000-8000-000000000007',offPage.id),null);assert.equal((await getCompanyJobs(r.client(ids.other),ids.companyEntity)).items.some(x=>x.status==='draft'),false);
 const applications=[];for(let page=1;page<=3;page++){const result=await getCompanyJobApplications(client,ids.companyEntity,page);assert.ok(result.items.length<=20);assert.equal(result.hasMore,page<3);applications.push(...result.items)}assert.equal(new Set(applications.map(x=>x.id)).size,applications.length);assert.ok(applications.length>=51);
 assert.equal((await getCompanyJobs(client,ids.companyEntity,9999)).items.length,0);assert.equal((await getCompanyJobApplications(client,ids.companyEntity,9999)).items.length,0);const otherVisible=(await getCompanyJobApplications(r.client(ids.other),ids.companyEntity)).items;assert.ok(otherVisible.every(x=>x.applicant?.id===ids.other));
 const checks=await db.query(fs.readFileSync('src/db/checks/0031_jobs_management_pagination_preflight.sql','utf8'));assert.ok(checks.rows.every(x=>x.passed));
 console.log('PASS J06 stable/disjoint bounded owner Job and application pages, exact off-page editor, malformed/empty pages and foreign RLS isolation');
}finally{await r.idle();await db.close()}})().catch(e=>{console.error(e);process.exitCode=1});
