/* eslint-disable @typescript-eslint/no-require-imports -- Actual job APIs and PostgreSQL/RLS; notifications stubbed, no external writes. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,f);
let activeClient;Module._load=function(n,...a){if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>activeClient};if(n==='@/lib/notifications/events')return{publishNotificationEvent:async()=>{}};return load.call(this,n,...a)};
(async()=>{const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb(),{db,ids}=r;try{
 for(const file of ['0009_jobs_structured_fields.sql','0029_jobs_discovery.sql','0030_jobs_management_access.sql','0032_jobs_technical_requirements.sql'])await db.exec(fs.readFileSync('src/db/migrations/'+file,'utf8'));
 const client=actor=>{const c=r.client(actor);return{...c,from(t){const q=c.from(t),then=q.then;q.then=(resolve,reject)=>then.call(q,v=>v).catch(e=>({data:null,error:{code:e.code,message:e.message}})).then(resolve,reject);return q;}}};

 const create=require(root+'/src/app/api/company/jobs/route.ts').POST;
 const make=extra=>{const f=new FormData();for(const[k,v]of Object.entries({title:'Explicit welding role',description:'A complete description for this technical welding position.',status:'draft',...extra}))f.set(k,v);return new Request('http://local/jobs',{method:'POST',body:f});};
 activeClient=client(ids.company);delete process.env.WELDOO_JOBS_TECHNICAL_V21_ENABLED;
 assert.equal((await create(make({professionalRoles:'["welder"]'}))).status,400);
 process.env.WELDOO_JOBS_TECHNICAL_V21_ENABLED='true';
 const fields={professionalRoles:'["welder","welding_inspector"]',welderTypes:'["TIG Welder (GTAW)"]',weldingPositions:'["PA — Flat butt weld"]',inspectionMethods:'["Ultrasonic Testing (UT)","Custom, exact inspection"]',weldingProcesses:'TIG',materials:'Steel'};
 const created=await create(make(fields));assert.equal(created.status,200);const id=(await created.json()).jobId;
 const sql=async(q,args=[])=>{await r.idle();await db.exec('reset role');return db.query(q,args)};
 let row=(await sql('select * from public.jobs where id=$1',[id])).rows[0];assert.deepEqual(row.professional_roles,['welder','welding_inspector']);assert.deepEqual(row.inspection_methods,['Ultrasonic Testing (UT)','Custom, exact inspection']);assert.deepEqual(row.required_certifications,[]);
 assert.equal((await create(make({jobId:id}))).status,200);row=(await sql('select * from public.jobs where id=$1',[id])).rows[0];assert.deepEqual(row.professional_roles,['welder','welding_inspector']);
 const query=async(filters={},actor=null)=>(await r.as(actor,'select public.jobs_discovery_technical_page($1::jsonb,1) result',[JSON.stringify(filters)])).rows[0].result;
 assert.equal((await query({roles:['welder']})).totalCount,0);
 const patch=require(root+'/src/app/api/company/jobs/[jobId]/status/route.ts').PATCH;assert.equal((await patch(new Request('http://local/status',{method:'PATCH',body:JSON.stringify({action:'publish'})}),{params:Promise.resolve({jobId:id})})).status,200);
 for(const actor of [null,ids.professional,ids.company,ids.training_provider]){const result=await query({roles:['sales_person','welder'],welderTypes:['TIG Welder (GTAW)'],positions:['PA — Flat butt weld'],inspectionMethods:['Custom, exact inspection'],materials:['Steel'],processes:['TIG']},actor);assert.equal(result.totalCount,1);assert.equal(result.items[0].id,id);assert.deepEqual(result.items[0].welding_positions,['PA — Flat butt weld']);assert.ok(!('created_by_profile_id'in result.items[0]));}
 assert.equal((await query({query:'Ultrasonic Testing'})).totalCount,1);
 const queries=require(root+'/src/lib/jobs/queries.ts');const rpcClient={rpc:async(name,args)=>({data:(await r.as(null,`select public.${name}($1::jsonb,$2) result`,[JSON.stringify(args.filters),args.page_number])).rows[0].result,error:null})};
 const listing=await queries.getJobsListing(rpcClient,{positions:['PA — Flat butt weld']});assert.equal(listing.items.length,1);assert.deepEqual(listing.items[0].professional_roles,['welder','welding_inspector']);
 const detail=await queries.getPublishedJobById(client(ids.professional),id);assert.deepEqual(detail.inspection_methods,['Ultrasonic Testing (UT)','Custom, exact inspection']);
 await assert.rejects(queries.getJobsListing({rpc:async()=>({data:{items:[{id,title:'Broken'}],totalCount:1,page:1,locations:[]},error:null})},{}));

 assert.equal((await query({roles:['welder'],inspectionMethods:['Radiographic Testing (RT)']})).totalCount,0);
 assert.equal((await create(make({jobId:id,professionalRoles:'[]',inspectionMethods:'[]'}))).status,200);row=(await sql('select * from public.jobs where id=$1',[id])).rows[0];assert.deepEqual(row.professional_roles,[]);assert.deepEqual(row.inspection_methods,[]);assert.deepEqual(row.welder_types,['TIG Welder (GTAW)']);
 for(const invalid of [{professionalRoles:'["administrator"]'},{weldingPositions:JSON.stringify(Array(25).fill('x'))},{inspectionMethods:'["line\\nbreak"]'}])assert.equal((await create(make(invalid))).status,400);
 await assert.rejects(sql("update public.jobs set professional_roles=array['administrator'] where id=$1",[id]),/check constraint/);await assert.rejects(sql("update public.jobs set inspection_methods=array_fill('x'::text,array[25]) where id=$1",[id]),/check constraint/);
 await assert.rejects(query({positions:Array(25).fill('x')}),/Invalid/);await assert.rejects(query({unexpected:true}),/Unsupported/);
 const {parseJobFilters,getJobsHref}=require(root+'/src/lib/jobs/queries.ts');const parsed=parseJobFilters({role:'welder',position:'PA — Flat butt weld',inspection:'Custom, exact inspection'});assert.deepEqual(parsed.inspectionMethods,['Custom, exact inspection']);const url=new URL(getJobsHref(parsed),'https://local');assert.equal(url.searchParams.get('inspection'),'Custom, exact inspection');
 const checks=await sql(fs.readFileSync('src/db/checks/0032_jobs_technical_preflight.sql','utf8'));assert.ok(checks.rows.every(x=>x.passed));
 console.log('PASS J07 explicit fields, flag-off rejection, omitted preservation/clear, roles/catalog/custom values, publish/read/filter OR-AND, no inferred certificates, SQL bounds/RLS, comma-preserving URLs and preflight');
}finally{await r.idle();await db.close()}})().catch(e=>{console.error(e);process.exitCode=1});
