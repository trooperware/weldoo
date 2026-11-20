/* eslint-disable @typescript-eslint/no-require-imports -- Calendar collection export against disposable PostgreSQL/RLS. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript'),root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let client;Module._load=function(n,...a){if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>client};return load.call(this,n,...a)};
(async()=>{
 const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb(),{db,ids}=r;
 try{
  await db.query("insert into course_events(training_provider_id,created_by_profile_id,type,title,description,status,starts_at)select $1,$2,'sector_event','Export review '||i,'Published review description','published','2026-11-22T10:00:00Z'::timestamptz from generate_series(1,205)i",[ids.providerEntity,ids.training_provider]);
  await db.query("insert into course_events(training_provider_id,created_by_profile_id,type,title,description,status)values($1,$2,'sector_event','Undated public','Date not yet confirmed','published')",[ids.providerEntity,ids.training_provider]);
  const {GET}=require(root+'/src/app/api/events/calendar/route.ts');const request=()=>GET(new Request('https://local.example/api/events/calendar?returnTo=private'));
  for(const actor of [null,ids.professional,ids.company,ids.training_provider]){
   const log=[];client=r.client(actor,{log});const response=await request();assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'private, no-store');assert.match(response.headers.get('content-disposition'),/weldoo-events\.ics/);const body=await response.text(),unfold=body.replaceAll('\r\n ','');
   assert.equal((body.match(/\r\nBEGIN:VEVENT\r\n/g)??[]).length,206);assert.equal(new Set([...unfold.matchAll(/UID:([^\r\n]+)/g)].map(m=>m[1])).size,206);
   assert.ok(!body.includes('Undated public')&&!body.includes('Private draft')&&!body.includes('returnTo=private'));assert.ok(unfold.includes('URL:https://local.example/events/'));assert.ok(log.filter(d=>d.table==='course_events').every(d=>d.range[1]===199));
  }
  const base=r.client(null);client={...base,from(table){const q=base.from(table),gt=q.gt,then=q.then;let second=false;q.gt=(...args)=>{second=true;return gt(...args)};q.then=(resolve,reject)=>second?Promise.resolve({data:null,error:{message:'Second page failed'}}).then(resolve,reject):then(resolve,reject);return q;}};
  const failure=await request();assert.equal(failure.status,503);assert.match(failure.headers.get('content-type'),/application\/json/);assert.doesNotMatch(await failure.text(),/BEGIN:VCALENDAR/);
  console.log('PASS collection ICS: 206 unique published dated events across 200-row batches, three roles/guest, drafts/courses/undated excluded, canonical URLs, private attachment and later-read failure yields no partial calendar.');
 }finally{await r.idle();await db.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
