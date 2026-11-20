/* eslint-disable @typescript-eslint/no-require-imports -- Real event platform endpoints, queries and disposable PostgreSQL/RLS. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),crypto=require('node:crypto'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
let activeClient;
Module._load=function(n,...a){if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>activeClient};if(n==='@/lib/auth/session')return{get getAppShellIdentity(){return this.getAppShellAuth},getAppShellAuth:async()=>null};if(n==='@/components/app/app-shell')return{AppShell:({children})=>children};return load.call(this,n,...a)};
(async()=>{
 const r=await require('./test-support/events-db.cjs').createEventsDb();
 try{
  const endpoint=require(root+'/src/app/api/events/[courseEventId]/calendar/route.ts').GET;
  const id=crypto.randomUUID(); await r.db.query("insert into public.course_events(id,training_provider_id,created_by_profile_id,type,title,description,status,starts_at,ends_at,location,published_at) values($1,$2,$3,'sector_event',$4,$5,'published','2026-11-22T10:00:00+01:00','2026-11-22T12:00:00+01:00','Girona, Spain',now())",[id,r.ids.providerEntity,r.ids.training_provider,'焊接'.repeat(60)+'; title, slash\\', 'Line 1\nBEGIN:VEVENT\nSUMMARY:Injected; comma, end']);
  const request=target=>endpoint(new Request('http://local/api/events/'+target+'/calendar?returnTo=secret'),{params:Promise.resolve({courseEventId:target})});
  activeClient=r.client(null);let res=await request(id);assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'private, no-store');assert.match(res.headers.get('content-type'),/text\/calendar/);assert.match(res.headers.get('content-disposition'),new RegExp(id));
  let content=await res.text(),unfold=content.replace(/\r\n /g,'');assert.ok(unfold.includes('UID:'+id+'@weldoo'));assert.ok(unfold.includes('DTSTART:20261122T090000Z'));assert.ok(unfold.includes('DTEND:20261122T110000Z'));assert.ok(unfold.includes('URL:http://local/events/'+id+'\r\n'));assert.ok(!unfold.includes('returnTo'));assert.equal(content.split('BEGIN:VEVENT').length-1,2);assert.ok(unfold.includes('DESCRIPTION:Line 1\\nBEGIN:VEVENT\\nSUMMARY:Injected\\; comma\\, end'));assert.equal(content.match(/\r\nBEGIN:VEVENT\r\n/g).length,1);assert.ok(content.split('\r\n').every(line=>Buffer.byteLength(line,'utf8')<=75));assert.ok(!content.includes('�'));
  assert.equal((await request('bad')).status,404);assert.equal((await request(crypto.randomUUID())).status,404);
  await r.idle();await r.db.exec('reset role');await r.db.query("update public.course_events set status='draft' where id=$1",[id]);assert.equal((await request(id)).status,404);
  await r.idle();await r.db.exec('reset role');await r.db.query("update public.course_events set status='published',starts_at=null,ends_at=null where id=$1",[id]);assert.equal((await request(id)).status,422);
  await r.idle();await r.db.exec('reset role');await r.db.query("update public.course_events set type='webinar',starts_at=now() where id=$1",[id]);assert.equal((await request(id)).status,404);
  activeClient=r.client(null,{failTable:'course_events'});assert.equal((await request(id)).status,503);
  console.log('PASS E16 published-only RLS export, private/error headers, UTC dates, stable UID, text escaping/injection, UTF-8 folding, canonical URL, missing dates, course/draft denial and read errors');
 }finally{await r.idle();await r.db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
