/* eslint-disable @typescript-eslint/no-require-imports -- Actual job APIs and PostgreSQL/RLS; notifications stubbed, no external writes. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,f);
let activeClient;Module._load=function(n,...a){if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>activeClient};if(n==='@/lib/notifications/events')return{publishNotificationEvent:async()=>{}};return load.call(this,n,...a)};
(async()=>{const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb(),{db,ids}=r;try{
 for(const file of ['0009_jobs_structured_fields.sql','0029_jobs_discovery.sql','0030_jobs_management_access.sql','0032_jobs_technical_requirements.sql','0033_jobs_salary_period.sql','0048_jobs_salary_multiple_bands.sql'])await db.exec(fs.readFileSync('src/db/migrations/'+file,'utf8'));
 const client=actor=>{const c=r.client(actor);return{...c,from(t){const q=c.from(t),then=q.then;q.then=(resolve,reject)=>then.call(q,v=>v).catch(e=>({data:null,error:{code:e.code,message:e.message}})).then(resolve,reject);return q;}}};


 const create=require(root+'/src/app/api/company/jobs/route.ts').POST;
 const make=extra=>{const f=new FormData();for(const[k,v]of Object.entries({title:'Explicit salary test',description:'A complete description for this local welding position.',status:'published',salaryMin:'30000',salaryMax:'40000',salaryCurrency:'EUR',salaryVisible:'true',...extra}))f.set(k,v);return new Request('http://local/jobs',{method:'POST',body:f});};
 activeClient=client(ids.company);process.env.WELDOO_JOBS_TECHNICAL_V21_ENABLED='true';delete process.env.WELDOO_JOBS_SALARY_V21_ENABLED;assert.equal((await create(make({salaryPeriod:'year'}))).status,400);
 process.env.WELDOO_JOBS_SALARY_V21_ENABLED='true';
 const sql=async(q,args=[])=>{await r.idle();await db.exec('reset role');return db.query(q,args)};
 const variants=[['annual',{salaryPeriod:'year'}],['legacy',{}],['hourly',{salaryPeriod:'hour'}],['monthly',{salaryPeriod:'month'}],['usd',{salaryPeriod:'year',salaryCurrency:'USD'}],['hidden',{salaryPeriod:'year',salaryVisible:'false'}],['at25000',{salaryPeriod:'year',salaryMin:'25000',salaryMax:'25000'}],['at70000',{salaryPeriod:'year',salaryMin:'70000',salaryMax:'70000'}],['maximum',{salaryPeriod:'year',salaryMin:'2147483647',salaryMax:'2147483647'}],['zero',{salaryPeriod:'year',salaryMin:'0',salaryMax:''}],['unknown',{salaryPeriod:'year',salaryMin:'',salaryMax:''}]];const samples={};
 for(const[key,values]of variants){const response=await create(make({...values,title:'Salary '+key}));assert.equal(response.status,200);samples[key]=(await response.json()).jobId;}
 const query=async(band,actor=null)=>(await r.as(actor,'select public.jobs_discovery_salary_page($1::jsonb,1) result',[JSON.stringify(band?{salaryBand:band}:{} )])).rows[0].result;
 for(const actor of [null,ids.professional,ids.company,ids.training_provider]){const result=await query('25to35',actor);assert.deepEqual(new Set(result.items.map(x=>x.id)),new Set([samples.annual,samples.at25000,samples.zero]));}
 assert.ok(!(await query('under25')).items.some(x=>x.id===samples.at25000));assert.ok(!(await query('50to70')).items.some(x=>x.id===samples.at70000));const upper=await query('70plus');assert.ok(upper.items.some(x=>x.id===samples.at70000));assert.ok(upper.items.some(x=>x.id===samples.maximum));assert.ok(!upper.items.some(x=>x.id===samples.unknown));
 const multi=async(bands,extra={},actor=null)=>(await r.as(actor,'select public.jobs_discovery_salary_page($1::jsonb,1) result',[JSON.stringify({salaryBands:bands,...extra})])).rows[0].result;
 const expectedUnion=new Set([...(await query('25to35')).items,...(await query('70plus')).items].map(x=>x.id));
 for(const actor of [null,ids.professional,ids.company,ids.training_provider]) {const result=await multi(['25to35','70plus'],{},actor);assert.deepEqual(new Set(result.items.map(x=>x.id)),expectedUnion);assert.equal(result.totalCount,expectedUnion.size);}
 assert.equal((await multi(['25to35','35to50'])).items.filter(x=>x.id===samples.annual).length,1,'Overlapping bands cannot duplicate jobs');
 assert.equal((await multi(['25to35','70plus'],{query:'Salary at70000'})).totalCount,1);
 assert.equal((await multi([])).totalCount,(await query()).totalCount);
 await assert.rejects(multi(['invalid']),/Invalid salary/);await assert.rejects(multi('25to35'),/Invalid salary/);await assert.rejects(multi([25]),/Invalid salary/);
 const all=await query();assert.equal(all.items.find(x=>x.id===samples.hidden).salary_min,null);
 assert.equal((await create(make({jobId:samples.annual}))).status,200);assert.equal((await sql('select salary_period from public.jobs where id=$1',[samples.annual])).rows[0].salary_period,'year');assert.equal((await create(make({jobId:samples.annual,salaryPeriod:''}))).status,200);assert.equal((await sql('select salary_period from public.jobs where id=$1',[samples.annual])).rows[0].salary_period,null);
 assert.equal((await create(make({salaryPeriod:'day'}))).status,400);await assert.rejects(sql("update public.jobs set salary_period='day' where id=$1",[samples.annual]),/check constraint/);await assert.rejects(query('unknown'),/Invalid salary/);
 const {parseJobFilters,getJobsHref}=require(root+'/src/lib/jobs/queries.ts'),{formatJobSalary,jobReturnHref}=require(root+'/src/lib/jobs/presentation.ts');assert.equal(parseJobFilters({salary:'25to35'}).salaryBands[0],'25to35');assert.equal(parseJobFilters({salary:'weird'}).salaryBands.length,0);assert.match(getJobsHref(parseJobFilters({salary:'25to35'})),/salary=25to35/);assert.match(jobReturnHref('/jobs?salary=25to35&page=2'),/salary=25to35/);assert.deepEqual(parseJobFilters({salary:['25to35','70plus','70plus']}).salaryBands,['25to35','70plus']);assert.equal(new URL(jobReturnHref('/jobs?salary=25to35&salary=70plus'),'http://local').searchParams.getAll('salary').length,2);
 const locations=['Barcelona, Spain','Bilbao, Spain'];
 for(const selected of [locations, locations.slice(1)]) {
   const parsed=parseJobFilters({location:selected.length===1?selected[0]:selected});
   assert.deepEqual(parsed.locations,selected);
   const back=new URL(jobReturnHref(getJobsHref(parsed)),'https://local');
   assert.deepEqual(back.searchParams.getAll('location'),selected);
 }
 assert.equal(formatJobSalary({salary_visible:true,salary_min:0,salary_max:25,salary_currency:'EUR',salary_period:'hour'}),'€0 - €25 / hour');assert.equal(formatJobSalary({salary_visible:true,salary_min:30000,salary_max:null,salary_currency:'EUR',salary_period:null}),'From €30,000 · Period not specified');
 const checks=await sql(fs.readFileSync('src/db/checks/0033_jobs_salary_preflight.sql','utf8'));assert.ok(checks.rows.every(x=>x.passed));
 await sql("insert into public.jobs(company_id,created_by_profile_id,title,description,status,salary_visible,salary_min,salary_max,salary_currency,salary_period) select $1,$2,'V23 pagination '||i,'Isolated pagination fixture','published',true,30000,40000,'EUR','year' from generate_series(1,45)i",[ids.companyEntity,ids.company]);
 const pages=[];for(let page=1;page<=3;page++){const result=(await r.as(null,'select public.jobs_discovery_salary_page($1::jsonb,$2) result',[JSON.stringify({salaryBands:['25to35','35to50'],query:'V23 pagination'}),page])).rows[0].result;assert.equal(result.totalCount,45);pages.push(...result.items);}
 assert.equal(pages.length,45);assert.equal(new Set(pages.map(x=>x.id)).size,45,'Multiple bands must paginate without duplicates');
 console.log('PASS J08 explicit period, old amounts unclassified, flags/omission/clear, annual-EUR-only visible overlap bands with exact boundaries/INT_MAX/zero, RPC redaction, SQL constraints, URLs/display and preflight');
}finally{await r.idle();await db.close()}})().catch(e=>{console.error(e);process.exitCode=1});
