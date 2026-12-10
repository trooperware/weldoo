/* eslint-disable @typescript-eslint/no-require-imports -- Executes the real query boundary with an isolated PostgreSQL client. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript'),root=process.cwd(),resolve=Module._resolveFilename;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {parseProfileTabSelection,profileTabHref}=require('../src/lib/profile/tabs.ts');
const {getOwnProfileTabData}=require('../src/lib/profile/own-tab-queries.ts');
const {createReviewDb}=require('./test-support/profile-tabs-db.cjs');
(async()=>{
 assert.deepEqual(parseProfileTabSelection({tab:'unknown',peoplePage:'-3'}),{tab:'about',pages:{}});
 assert.equal(parseProfileTabSelection({tab:['jobs','people']}).tab,'about');
 assert.deepEqual(parseProfileTabSelection({tab:'jobs',savedJobsPage:'2',appliedPage:'9999999999'}),{tab:'jobs',pages:{savedJobs:2}});
 assert.equal(profileTabHref('/professionals/id',{tab:'jobs',pages:{applied:2,savedJobs:3}}),'/professionals/id?tab=jobs&appliedPage=2&savedJobsPage=3');
 console.log('PASS tab/page parsing, malformed and duplicate query values, recoverable links');
 const r=await createReviewDb(),{ids,db}=r;
 await db.exec('alter table course_events add column company_id uuid references companies(id)');
 try{
  await db.query('update public.profiles set cover_url=$1 where id=$2',['https://example.test/professional-cover.jpg',ids.connected]);
  await db.query('update public.profiles set cover_url=$1 where id=$2',['https://example.test/account-cover.jpg',ids.company]);
  await db.query('update public.companies set cover_url=$1 where id=$2',['https://example.test/company-cover.jpg',ids.companyEntity]);
  await db.query('update public.training_providers set cover_url=$1 where id=$2',['https://example.test/school-cover.jpg',ids.providerEntity]);
  for(const session of [null,ids.other]){const log=[];assert.equal(await getOwnProfileTabData(r.client(session,{log}),ids.professional,'professional',{tab:'jobs',pages:{}}),null);assert.equal(log.length,0);}
  for(const role of ['company','training_provider']){const log=[];assert.equal(await getOwnProfileTabData(r.client(ids.professional,{log}),ids.professional,role,{tab:'jobs',pages:{}}),null);assert.equal(log.length,1);assert.equal(log[0].table,'profiles');}
  assert.equal(await getOwnProfileTabData(r.client(ids.inactive),ids.inactive,'professional',{tab:'people',pages:{}}),null);
  console.log('PASS no private reads for guest/another account; role mismatch and inactive denied at query boundary');
  for(const type of ['professional','company','training_provider']){
   const log=[],client=r.client(ids[type],{log});
   const people=await getOwnProfileTabData(client,ids[type],type,{tab:'people',pages:{}});
   assert.equal(people.people.find(p=>p.id===ids.connected).coverUrl,'https://example.test/professional-cover.jpg');
   const personIds=people.people.map(p=>p.id);assert.ok(personIds.includes(ids.connected));assert.ok(!personIds.includes(ids.pending)&&!personIds.includes(ids.rejected)&&!personIds.includes(ids.inactive));
   if(type==='professional'){assert.equal(people.people.find(p=>p.id===ids.company).coverUrl,'https://example.test/company-cover.jpg');assert.equal(people.people.find(p=>p.id===ids.training_provider).coverUrl,'https://example.test/school-cover.jpg');assert.equal(people.people.find(p=>p.id===ids.company).href,'/companies/'+ids.companyEntity);assert.equal(people.people.find(p=>p.id===ids.training_provider).href,'/training-providers/'+ids.providerEntity);}
   assert.ok(log.find(q=>q.table==='connections').filters.some(f=>f[1]==='status'&&f[2]==='accepted'));
   for(const tab of ['jobs','events','courses']){
    log.length=0;const data=await getOwnProfileTabData(client,ids[type],type,{tab,pages:{}});
    assert.ok(data.sections.length>=2 || (type==='training_provider'&&tab==='jobs'&&data.sections.length===1));
    for(const q of log){if(['job_applications','saved_items','course_event_interests'].includes(q.table))assert.ok(q.filters.some(f=>['profile_id','applicant_profile_id'].includes(f[1])&&f[2]===ids[type]));}
    if(tab==='jobs'){
     assert.equal(data.sections.some(s=>s.key==='applied'),type==='professional');assert.equal(data.sections.some(s=>s.key==='createdJobs'),type==='company');
     if(type==='professional'){const apps=data.sections.find(s=>s.key==='applied');assert.equal(apps.items.length,1);assert.equal(apps.items[0].status,'Viewed');}
     if(type==='company'){const draft=data.sections.find(s=>s.key==='createdJobs').items.find(i=>i.title.includes('draft'));assert.match(draft.href,/^\/company\/jobs\?job=[0-9a-f-]+$/);assert.equal(draft.managementHref,draft.href);}
    }else{
     const title=tab==='events'?'Published welding event':'Published TIG course';
     for(const s of data.sections.filter(s=>s.key!=='created')){assert.equal(s.items.length,1);assert.equal(s.items[0].title,title);assert.equal(s.items[0].status,s.key==='interested'?'Interested':'Saved');}
     assert.equal(data.sections.some(s=>s.key==='created'),type==='training_provider'||(tab==='events'&&type==='company'));
     if(type==='training_provider'){const draft=data.sections.find(s=>s.key==='created').items.find(i=>i.status==='Draft');assert.equal(draft.href,tab==='events'?'/training-provider/academy?item='+draft.id:'/training-provider/academy?scope=courses&item='+draft.id);}
    }
   }
   console.log('PASS '+type+': accepted People, entity links, own activity filters, role-specific sections and event/course separation');
  }
  const authFailure=r.client(ids.professional);authFailure.auth.getUser=async()=>({data:{user:null},error:{message:'Session unavailable'}});
  await assert.rejects(()=>getOwnProfileTabData(authFailure,ids.professional,'professional',{tab:'jobs',pages:{}}));
  await r.idle();await db.exec('reset role');
  for(const owner of [ids.company,ids.professional])await db.query("insert into public.saved_items(profile_id,item_type,job_id)values($1,'job',$2)",[owner,ids.draftJob]);
  await db.query('insert into public.course_event_interests(profile_id,course_event_id)values($1,$2),($3,$2)',[ids.training_provider,ids.draftCourse,ids.professional]);
  const companyJobs=await getOwnProfileTabData(r.client(ids.company),ids.company,'company',{tab:'jobs',pages:{}});
  const savedDraft=companyJobs.sections.find(s=>s.key==='savedJobs').items.find(i=>i.title.includes('draft'));assert.equal(savedDraft.href,null);assert.equal(savedDraft.status,'Saved · Draft');
  const personalJobs=await getOwnProfileTabData(r.client(ids.professional),ids.professional,'professional',{tab:'jobs',pages:{}});assert.ok(personalJobs.sections.find(s=>s.key==='savedJobs').items.some(i=>i.title==='Job no longer available'&&i.href===null));
  const providerCourses=await getOwnProfileTabData(r.client(ids.training_provider),ids.training_provider,'training_provider',{tab:'courses',pages:{}});assert.ok(providerCourses.sections.find(s=>s.key==='interested').items.some(i=>i.status==='Interested · Draft'&&i.href===null));
  const personalCourses=await getOwnProfileTabData(r.client(ids.professional),ids.professional,'professional',{tab:'courses',pages:{}});assert.ok(!personalCourses.sections.find(s=>s.key==='interested').items.some(i=>i.title.includes('draft')));
  console.log('PASS unavailable targets respect RLS; owned private items do not link to unavailable public detail');
  await assert.rejects(()=>getOwnProfileTabData(r.client(ids.professional,{failTable:'saved_items'}),ids.professional,'professional',{tab:'jobs',pages:{}}));
  await r.idle(); console.log('PASS query failures propagate for retry');
  // Add a full extra page; ordering/range in the real query chooses the next records.
  await db.exec('reset role');
  for(let i=0;i<22;i++){const id='55000000-0000-4000-8000-'+String(i).padStart(12,'0');await db.query('insert into auth.users values($1)',[id]);await db.query("insert into public.profiles(id,profile_type,status,display_name,onboarding_completed)values($1,'professional','active',$2,true)",[id,'Paged connection '+i]);await db.query("insert into public.connections(requester_profile_id,recipient_profile_id,status)values($1,$2,'accepted')",[ids.professional,id]);}
  const first=await getOwnProfileTabData(r.client(ids.professional),ids.professional,'professional',{tab:'people',pages:{}}),second=await getOwnProfileTabData(r.client(ids.professional),ids.professional,'professional',{tab:'people',pages:{people:2}});
  assert.equal(first.people.length,20);assert.equal(first.peopleHasMore,true);assert.ok(second.people.length>0);assert.ok(!first.people.some(p=>second.people.some(q=>p.id===q.id)));
  console.log('PASS read errors propagate and pagination advances without overlapping connections');
  await r.idle(); await db.exec('reset role');
  for (let i=0;i<23;i++) {
   const job='66000000-0000-4000-8000-'+String(i).padStart(12,'0');
   await db.query("insert into public.jobs(id,company_id,created_by_profile_id,title,description,status,work_mode,contract_type) values($1,$2,$3,$4,'A complete isolated job description.','published','hybrid','freelance')",[job,ids.companyEntity,ids.company,'Paged job '+i]);
   await db.query("insert into public.saved_items(profile_id,item_type,job_id)values($1,'job',$2)",[ids.professional,job]);
   await db.query("insert into public.job_applications(job_id,applicant_profile_id,message)values($1,$2,'An isolated application message.')",[job,ids.professional]);
  }
  for (const [type,key,expected] of [['professional','savedJobs',25],['professional','applied',24],['company','createdJobs',25]]) {
   const selection=page=>({tab:'jobs',pages:{[key]:page}});
   const load=async page=>(await getOwnProfileTabData(r.client(ids[type]),ids[type],type,selection(page))).sections.find(s=>s.key===key);
   const first=await load(1),second=await load(2),beyond=await load(999);
   assert.equal(first.total,expected);assert.equal(second.total,expected);assert.equal(beyond.total,expected);
   assert.equal(first.items.length,20);assert.equal(first.hasMore,true);assert.equal(second.items.length,expected-20);assert.equal(second.hasMore,false);assert.equal(beyond.items.length,0);
   assert.ok(!first.items.some(a=>second.items.some(b=>a.id===b.id)));
   const sample=first.items.find(x=>x.title.startsWith('Paged job'));assert.equal(sample.workMode,'hybrid');assert.equal(sample.contractType,'freelance');assert.ok(sample.jobId);
  }
  console.log('PASS J10 actual job totals, stable independent pages, out-of-range recovery, role sections and card metadata');
  // Direct underlying PostgreSQL reads still enforce owner/participant RLS.
  const outsider=r.client(ids.other);let rows=await outsider.from('job_applications').select('id').eq('applicant_profile_id',ids.professional);assert.equal(rows.data.length,0);
  rows=await outsider.from('saved_items').select('id').eq('profile_id',ids.professional);assert.equal(rows.data.length,0);
  rows=await outsider.from('course_event_interests').select('id').eq('profile_id',ids.professional);assert.equal(rows.data.length,0);
  rows=await outsider.from('connections').select('id').eq('requester_profile_id',ids.professional);assert.equal(rows.data.length,0);
  const guest=r.client(null);for(const table of ['job_applications','saved_items','course_event_interests','connections']){await assert.rejects(async()=>await guest.from(table).select('id'),error=>error.code==='42501');}
  console.log('PASS actual PostgreSQL RLS isolates applications, saved items, interests and connections for outsider and guest');
 }finally{await db.close();}
})().catch(e=>{console.error(e.message,e.code);process.exitCode=1});
