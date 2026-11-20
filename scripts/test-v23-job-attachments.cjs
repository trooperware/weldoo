/* eslint-disable @typescript-eslint/no-require-imports -- Isolated SQL/RLS and real download handler; no remote storage writes. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
require.extensions['.tsx']=require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let activeClient;Module._load=function(n,...a){if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>activeClient};return load.call(this,n,...a)};
(async()=>{const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb(),{db,ids}=r;try{
 await db.exec("create role service_role;create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(id uuid default gen_random_uuid() primary key,bucket_id text,name text,unique(bucket_id,name));alter table storage.objects enable row level security;grant usage on schema storage to anon,authenticated;grant select,insert,delete on storage.objects to anon,authenticated;");
 for(const f of ['0009_jobs_structured_fields.sql','0030_jobs_management_access.sql','0049_job_attachments.sql'])await db.exec(fs.readFileSync('src/db/migrations/'+f,'utf8'));
 const asset='55000000-0000-4000-8000-000000000001',file={id:asset,name:'Job description.pdf',path:`${ids.company}/${asset}.pdf`,size:1234,type:'application/pdf'};
 const sql=async(q,args=[])=>{await r.idle();await db.exec('reset role');return db.query(q,args)};
 await sql("insert into storage.objects(bucket_id,name)values('job-attachments',$1)",[file.path]);
 await r.as(ids.company,'update public.jobs set attachments=$1::jsonb where id=$2',[JSON.stringify([file]),ids.job]);
 for(const actor of [null,ids.professional,ids.company,ids.training_provider])assert.equal((await r.as(actor,'select name from storage.objects where name=$1',[file.path])).rows.length,1);
 for(const bad of [{...file,path:ids.other+'/'+asset+'.pdf'},{...file,size:10485761},{...file,name:'../bad.pdf'},{...file,name:'bad.html'},{...file,type:'text/html'},{...file,size:-1}])await assert.rejects(r.as(ids.company,'update public.jobs set attachments=$1::jsonb where id=$2',[JSON.stringify([bad]),ids.job]),/check constraint/);
 await assert.rejects(r.as(ids.company,'update public.jobs set attachments=$1::jsonb where id=$2',[JSON.stringify([file,file]),ids.job]),/check constraint/);
 assert.equal((await r.as(ids.company,"delete from storage.objects where name=$1 returning name",[file.path])).rows.length,0,'Linked files cannot be removed before unlinking');
 let signedCalls=0;
 function client(actor){return {...r.client(actor),storage:{from(bucket){assert.equal(bucket,'job-attachments');return {async createSignedUrl(path,ttl,options){signedCalls++;assert.equal(ttl,60);assert.equal(options.download,file.name);const allowed=(await r.as(actor,'select name from storage.objects where bucket_id=$1 and name=$2',[bucket,path])).rows.length;return allowed?{data:{signedUrl:'https://storage.example.test/signed-document'},error:null}:{data:null,error:{message:'Forbidden'}};}}}}};}
 process.env.WELDOO_JOB_ATTACHMENTS_V23_ENABLED='true';const get=require(root+'/src/app/api/jobs/[jobId]/attachments/[attachmentId]/route.ts').GET;
 const download=(jobId=ids.job,attachmentId=asset)=>get(new Request('http://local/download'),{params:Promise.resolve({jobId,attachmentId})});
 activeClient=client(null);const response=await download();assert.equal(response.status,303);assert.equal(response.headers.get('Cache-Control'),'private, no-store');
 const {JobAttachments}=require(root+'/src/components/jobs/job-attachments.tsx');
 const markup=require('react-dom/server').renderToStaticMarkup(await JobAttachments({jobId:ids.job}));assert.match(markup,/Additional info/);assert.match(markup,/Job description.pdf/);assert.match(markup,/1 KB/);assert.ok(markup.includes(`/api/jobs/${ids.job}/attachments/${asset}`));
 for(const [extension,type] of Object.entries(require(root+'/src/lib/jobs/attachments.ts').JOB_ATTACHMENT_TYPES)){const sample={...file,name:'Document.'+extension,path:ids.company+'/'+asset+'.'+extension,type};assert.equal((await sql('select public.valid_job_attachments($1::jsonb,$2) valid',[JSON.stringify([sample]),ids.company])).rows[0].valid,true);}
 const calls=signedCalls;assert.equal((await download(ids.job,'55000000-0000-4000-8000-000000000099')).status,404);assert.equal(signedCalls,calls);assert.equal((await download('bad',asset)).status,404);
 await sql("update public.jobs set status='draft' where id=$1",[ids.job]);activeClient=client(null);assert.equal((await download()).status,404);
 for(const actor of [null,ids.professional,ids.training_provider])assert.equal((await r.as(actor,'select name from storage.objects where name=$1',[file.path])).rows.length,0,'Draft attachment must not be publicly readable');
 activeClient=client(ids.company);assert.equal((await download()).status,303);
 await r.as(ids.company,'update public.jobs set attachments=\'[]\'::jsonb where id=$1',[ids.job]);assert.equal((await r.as(ids.company,'delete from storage.objects where name=$1 returning name',[file.path])).rows.length,1);
 await assert.rejects(r.as(ids.professional,"insert into storage.objects(bucket_id,name)values('job-attachments',$1)",[ids.professional+'/'+asset+'.pdf']),/row-level security/);
 await assert.rejects(r.as(ids.company,"insert into storage.objects(bucket_id,name)values('job-attachments',$1)",[ids.other+'/'+asset+'.pdf']),/row-level security/);
 delete process.env.WELDOO_JOB_ATTACHMENTS_V23_ENABLED;assert.equal((await download()).status,404);
 const bucket=(await sql("select * from storage.buckets where id='job-attachments'")).rows[0];assert.equal(bucket.public,false);assert.equal(Number(bucket.file_size_limit),10485760);
 console.log('PASS J07 private bucket, exact formats/10MB/owner constraints, publication/RLS, hidden foreign files, linked removal protection, real download route authorization, no-store short signed links and flag off');
}finally{await r.idle();await db.close()}})().catch(e=>{console.error(e);process.exitCode=1});
