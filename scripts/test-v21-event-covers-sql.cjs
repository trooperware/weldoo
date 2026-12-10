/* eslint-disable @typescript-eslint/no-require-imports -- Real cover endpoints, Sharp decoding and PostgreSQL/RLS. Storage binary delivery uses a disposable adapter. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),crypto=require('node:crypto'),sharp=require('sharp'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
let activeClient;
Module._load=function(n,...a){if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>activeClient};return load.call(this,n,...a)};
(async()=>{
 const r=await require('./test-support/events-db.cjs').createEventsDb(),{db,ids}=r;
 const media=await require('./test-support/event-covers-db.cjs').addOrganisationEventSchema(r);
 const upload=require(root+'/src/app/api/events/covers/route.ts').POST,get=require(root+'/src/app/api/events/covers/[ownerId]/[assetName]/route.ts').GET,create=require(root+'/src/app/api/events/route.ts').POST,edit=require(root+'/src/app/api/training-provider/academy/route.ts').POST;
 const status=require(root+'/src/app/api/training-provider/academy/[courseEventId]/status/route.ts').PATCH;
 const png=await sharp({create:{width:1800,height:900,channels:3,background:'#153d52'}}).png().toBuffer();
 const file=(data=png,type='image/png')=>new File([data],'cover.png',{type});
 const up=(asset=file(),viewer)=>{const body=new FormData();body.set('cover',asset);return upload(new Request('http://local/api/events/covers',{method:'POST',body,headers:viewer?{'X-Weldoo-Viewer':viewer}:{}}))};
 const read=path=>{const [ownerId,assetName]=path.split('/');return get(new Request('http://local/media'),{params:Promise.resolve({ownerId,assetName})})};
 const form=(extra={})=>{const f=new FormData();for(const[k,v]of Object.entries({mode:'in_person',title:'Covered event review',description:'A genuine event for testing persistent cover images.',status:'draft',...extra}))f.set(k,v);return new Request('http://local/api/events',{method:'POST',body:f,headers:{'X-Weldoo-Event-Request':crypto.randomUUID(),'X-Weldoo-Viewer':ids.training_provider}})};
 const editForm=(id,path,extra={})=>{const f=new FormData();for(const[k,v]of Object.entries({courseEventId:id,type:'sector_event',title:'Covered event review',description:'A genuine event for testing persistent cover images.',status:'draft',coverPath:path,...extra}))f.set(k,v);return new Request('http://local/management',{method:'POST',body:f,headers:{'X-Weldoo-Viewer':ids.training_provider}})};
 const admin=async(sql,args=[])=>{await r.idle();await db.exec('reset role');return db.query(sql,args)};
 const patch=(id,action)=>status(new Request('http://local/status',{method:'PATCH',body:JSON.stringify({action}),headers:{'Content-Type':'application/json'}}),{params:Promise.resolve({courseEventId:id})});
 try{
  process.env.WELDOO_EVENT_COVERS_V21_ENABLED='true';process.env.WELDOO_EVENTS_DISCOVERY_V21_ENABLED='true';
  for(const[actor,expected]of [[null,401],[ids.professional,403],[ids.inactive,403]]){activeClient=media.client(actor);assert.equal((await up()).status,expected)}
  activeClient=media.client(ids.company);
  const companyUpload=await up(file(),ids.company);
  assert.equal(companyUpload.status,200);
  const companyCover=(await companyUpload.json()).path;
  assert.ok(companyCover.startsWith(ids.company+'/'));
  assert.equal((await read(companyCover)).status,200);
  activeClient=media.client(ids.training_provider);
  assert.equal((await read(companyCover)).status,404);
  assert.equal((await up(file(),ids.company)).status,409);
  for(const asset of [file(Buffer.from('<svg/>'),'image/svg+xml'),file(Buffer.from('not a photo'),'image/png'),file(png,'image/jpeg'),file(Buffer.alloc(3145729),'image/png'),file(await sharp({create:{width:12001,height:1,channels:3,background:'red'}}).png().toBuffer())])assert.equal((await up(asset)).status,400);
  const duplicated=new FormData();duplicated.append('cover',file());duplicated.append('cover',file());assert.equal((await upload(new Request('http://local/upload',{method:'POST',body:duplicated}))).status,400);
  activeClient=media.client(ids.training_provider,{failUpload:true});assert.equal((await up()).status,503);activeClient=media.client(ids.training_provider);
  let response=await up();assert.equal(response.status,200);const path=(await response.json()).path;assert.ok(path.startsWith(ids.training_provider+'/'));assert.ok(path.endsWith('.webp'));
  response=await read(path);assert.equal(response.status,200);assert.equal(response.headers.get('Content-Type'),'image/webp');assert.equal(response.headers.get('Cache-Control'),'private, no-store');assert.equal(response.headers.get('X-Content-Type-Options'),'nosniff');const normalized=await sharp(Buffer.from(await response.arrayBuffer())).metadata();assert.equal(normalized.format,'webp');assert.equal(normalized.width,1600);assert.equal(normalized.height,800);assert.equal(normalized.exif,undefined);
  activeClient=media.client(null);assert.equal((await read(path)).status,404);activeClient=media.client(ids.professional);assert.equal((await read(path)).status,404);activeClient=media.client(ids.training_provider);
  console.log('PASS upload authorization/session, real byte/type/dimension/size validation, normalization, recoverable errors and owner-only unlinked previews');
  response=await create(form({coverPath:path}));assert.equal(response.status,200);const id=(await response.json()).courseEventId;
  assert.equal((await admin('select cover_path from public.course_events where id=$1',[id])).rows[0].cover_path,path);
  for(const actor of [null,ids.professional,ids.company]){activeClient=media.client(actor);assert.equal((await read(path)).status,404)}activeClient=media.client(ids.training_provider);
  assert.equal((await create(form({coverPath:ids.professional+'/'+crypto.randomUUID()+'.webp'}))).status,400);
  assert.equal((await create(form({coverPath:ids.training_provider+'/'+crypto.randomUUID()+'.webp'}))).status,503);
  assert.equal((await edit(editForm(id,path,{type:'online_course'}))).status,400);
  const ownMissing=ids.training_provider+'/'+crypto.randomUUID()+'.webp';await assert.rejects(()=>r.as(ids.training_provider,'update public.course_events set cover_path=$2 where id=$1',[id,ownMissing]));
  const fake=ids.professional+'/'+crypto.randomUUID()+'.webp';await assert.rejects(()=>r.as(ids.professional,"insert into storage.objects(bucket_id,name)values('event-covers',$1)",[fake]));
  assert.equal((await r.as(ids.training_provider,"update storage.objects set metadata='{}' where bucket_id='event-covers' and name=$1 returning id",[path])).rows.length,0);
  assert.equal((await r.as(ids.training_provider,"delete from storage.objects where bucket_id='event-covers' and name=$1 returning id",[path])).rows.length,0);
  assert.equal((await patch(id,'publish')).status,200);activeClient=media.client(null);assert.equal((await read(path)).status,200);
  const {getEventDiscovery}=require(root+'/src/lib/events/queries.ts'),{parseEventSelection}=require(root+'/src/lib/events/filters.ts');const log=[];const result=await getEventDiscovery(media.client(null,{log}),parseEventSelection({}));assert.equal(result.items.find(item=>item.id===id).cover_path,path);assert.equal(log.filter(q=>q.table==='course_events'&&q.select?.includes('cover_path')).length,1);
  const detail=await require(root+'/src/lib/academy/queries.ts').getPublishedAcademyItemById(activeClient,id,{eventCover:true});assert.equal(detail.cover_path,path);
  const fallback=await getEventDiscovery(media.client(null,{failTable:'course_events'}),parseEventSelection({}));assert.equal(fallback.totalCount,result.totalCount);assert.ok(!fallback.items.find(item=>item.id===id).cover_path);
  activeClient=media.client(ids.training_provider);assert.equal((await patch(id,'archive')).status,200);activeClient=media.client(null);assert.equal((await read(path)).status,404);activeClient=media.client(ids.training_provider);assert.equal((await read(path)).status,200);
  const retained=await editForm(id,path).formData();retained.delete('coverPath');assert.equal((await edit(new Request('http://local/management',{method:'POST',body:retained,headers:{'X-Weldoo-Viewer':ids.training_provider}}))).status,200);assert.equal((await admin('select cover_path from public.course_events where id=$1',[id])).rows[0].cover_path,path);
  assert.equal((await edit(editForm(id,''))).status,200);assert.equal((await admin('select cover_path from public.course_events where id=$1',[id])).rows[0].cover_path,null);
  assert.equal((await r.as(ids.training_provider,"delete from storage.objects where bucket_id='event-covers' and name=$1 returning id",[path])).rows.length,1);
  console.log('PASS private drafts, published guest reads, archive revocation without a shared cache, immutable/linked object protection, schema ownership guard, one bounded batch query and saved removal');
  process.env.WELDOO_EVENT_COVERS_V21_ENABLED='false';assert.equal((await up()).status,404);assert.equal((await read(path)).status,404);assert.equal((await create(form({coverPath:ownMissing}))).status,400);assert.equal((await create(form())).status,200);
  const checks=await admin(fs.readFileSync(root+'/src/db/checks/0024_event_covers_preflight.sql','utf8'));assert.ok(checks.rows.every(x=>x.passed),JSON.stringify(checks.rows));
  console.log('PASS flag-off compatibility and all 0024 preflight checks; no remote writes');
 }finally{delete process.env.WELDOO_EVENT_COVERS_V21_ENABLED;delete process.env.WELDOO_EVENTS_DISCOVERY_V21_ENABLED;await r.idle();await db.close()}
 const legacy=await require('./test-support/profile-tabs-db.cjs').createReviewDb();try{await legacy.db.exec(fs.readFileSync(root+'/src/db/migrations/0023_academy_management_access.sql','utf8'));const oldMedia=await require('./test-support/event-covers-db.cjs').addEventCovers(legacy);activeClient=oldMedia.client(legacy.ids.training_provider);process.env.WELDOO_EVENT_COVERS_V21_ENABLED='true';const uploaded=await up();assert.equal(uploaded.status,200);const oldPath=(await uploaded.json()).path;const response=await create(form({coverPath:oldPath,status:'published',startDate:new Date(Date.now()+7*86400000).toISOString().slice(0,10)}));assert.equal(response.status,200);const oldReceipt=await response.json();const listing=await require(root+'/src/lib/academy/queries.ts').getEventsListing(oldMedia.client(null),{});assert.equal(listing.items.find(item=>item.id===oldReceipt.courseEventId).cover_path,oldPath);console.log('PASS 0024 with legacy Events listing and no optional migration 0022');}finally{delete process.env.WELDOO_EVENT_COVERS_V21_ENABLED;await legacy.idle();await legacy.db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
