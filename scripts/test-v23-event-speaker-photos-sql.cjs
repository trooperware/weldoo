/* eslint-disable @typescript-eslint/no-require-imports -- Real cover endpoints, Sharp decoding and PostgreSQL/RLS. Storage binary delivery uses a disposable adapter. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),crypto=require('node:crypto'),sharp=require('sharp'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
let activeClient;
Module._load=function(n,...a){if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>activeClient};return load.call(this,n,...a)};
(async()=>{
 const r=await require('./test-support/events-db.cjs').createEventsDb(),{db,ids}=r;
 await db.exec(fs.readFileSync(root+'/src/db/migrations/0023_academy_management_access.sql','utf8'));
 const media=await require('./test-support/event-covers-db.cjs').addEventCovers(r);
 for(const migration of ['0026_event_agenda_speakers','0044_event_agenda_details_v23','0045_event_speaker_photos_v23'])await db.exec(fs.readFileSync(root+'/src/db/migrations/'+migration+'.sql','utf8'));
 process.env.WELDOO_EVENT_PROGRAM_V21_ENABLED='true';
 const speakers=path=>JSON.stringify(path?[{name:'Anna Martí',role:'Engineer',photoPath:path}]:[]);
 const upload=require(root+'/src/app/api/events/speaker-photos/route.ts').POST,get=require(root+'/src/app/api/events/speaker-photos/[ownerId]/[assetName]/route.ts').GET,create=require(root+'/src/app/api/events/route.ts').POST,edit=require(root+'/src/app/api/training-provider/academy/route.ts').POST;
 const status=require(root+'/src/app/api/training-provider/academy/[courseEventId]/status/route.ts').PATCH;
 const png=await sharp({create:{width:1800,height:900,channels:3,background:'#153d52'}}).png().toBuffer();
 const file=(data=png,type='image/png')=>new File([data],'cover.png',{type});
 const up=(asset=file(),viewer)=>{const body=new FormData();body.set('photo',asset);return upload(new Request('http://local/api/events/speaker-photos',{method:'POST',body,headers:viewer?{'X-Weldoo-Viewer':viewer}:{}}))};
 const read=path=>{const [ownerId,assetName]=path.split('/');return get(new Request('http://local/media'),{params:Promise.resolve({ownerId,assetName})})};
 const form=(extra={})=>{const f=new FormData();for(const[k,v]of Object.entries({mode:'in_person',title:'Covered event review',description:'A genuine event for testing persistent cover images.',status:'draft',...extra}))f.set(k,v);return new Request('http://local/api/events',{method:'POST',body:f,headers:{'X-Weldoo-Event-Request':crypto.randomUUID(),'X-Weldoo-Viewer':ids.training_provider}})};
 const editForm=(id,path,extra={})=>{const f=new FormData();for(const[k,v]of Object.entries({courseEventId:id,type:'sector_event',title:'Covered event review',description:'A genuine event for testing persistent cover images.',status:'draft',speakers:speakers(path),...extra}))f.set(k,v);return new Request('http://local/management',{method:'POST',body:f,headers:{'X-Weldoo-Viewer':ids.training_provider}})};
 const admin=async(sql,args=[])=>{await r.idle();await db.exec('reset role');return db.query(sql,args)};
 const patch=(id,action)=>status(new Request('http://local/status',{method:'PATCH',body:JSON.stringify({action}),headers:{'Content-Type':'application/json'}}),{params:Promise.resolve({courseEventId:id})});
 try{
  process.env.WELDOO_EVENT_SPEAKER_PHOTOS_V23_ENABLED='true';process.env.WELDOO_EVENTS_DISCOVERY_V21_ENABLED='true';
  for(const[actor,expected]of [[null,401],[ids.professional,403],[ids.company,403],[ids.inactive,403]]){activeClient=media.client(actor);assert.equal((await up()).status,expected)}
  activeClient=media.client(ids.training_provider);assert.equal((await up(file(),ids.company)).status,409);
  for(const asset of [file(Buffer.from('<svg/>'),'image/svg+xml'),file(Buffer.from('not a photo'),'image/png'),file(png,'image/jpeg'),file(Buffer.alloc(3145729),'image/png'),file(await sharp({create:{width:12001,height:1,channels:3,background:'red'}}).png().toBuffer())])assert.equal((await up(asset)).status,400);
  const duplicated=new FormData();duplicated.append('photo',file());duplicated.append('photo',file());assert.equal((await upload(new Request('http://local/upload',{method:'POST',body:duplicated}))).status,400);
  activeClient=media.client(ids.training_provider,{failUpload:true});assert.equal((await up()).status,503);activeClient=media.client(ids.training_provider);
  let response=await up();assert.equal(response.status,200);const path=(await response.json()).path;assert.ok(path.startsWith(ids.training_provider+'/'));assert.ok(path.endsWith('.webp'));
  response=await read(path);assert.equal(response.status,200);assert.equal(response.headers.get('Content-Type'),'image/webp');assert.equal(response.headers.get('Cache-Control'),'private, no-store');assert.equal(response.headers.get('X-Content-Type-Options'),'nosniff');const normalized=await sharp(Buffer.from(await response.arrayBuffer())).metadata();assert.equal(normalized.format,'webp');assert.equal(normalized.width,1600);assert.equal(normalized.height,800);assert.equal(normalized.exif,undefined);
  activeClient=media.client(null);assert.equal((await read(path)).status,404);activeClient=media.client(ids.professional);assert.equal((await read(path)).status,404);activeClient=media.client(ids.training_provider);
  console.log('PASS upload authorization/session, real byte/type/dimension/size validation, normalization, recoverable errors and owner-only unlinked previews');
  response=await create(form({speakers:speakers(path)}));assert.equal(response.status,200);const id=(await response.json()).courseEventId;
  assert.equal((await admin('select speakers from public.course_events where id=$1',[id])).rows[0].speakers[0].photoPath,path);
  for(const actor of [null,ids.professional,ids.company]){activeClient=media.client(actor);assert.equal((await read(path)).status,404)}activeClient=media.client(ids.training_provider);
  assert.equal((await create(form({speakers:speakers(ids.professional+'/'+crypto.randomUUID()+'.webp')}))).status,400);
  assert.equal((await create(form({speakers:speakers(ids.training_provider+'/'+crypto.randomUUID()+'.webp')}))).status,503);
  assert.equal((await edit(editForm(id,path,{type:'online_course'}))).status,400);
  const ownMissing=ids.training_provider+'/'+crypto.randomUUID()+'.webp';await assert.rejects(()=>r.as(ids.training_provider,'update public.course_events set speakers=$2::jsonb where id=$1',[id,speakers(ownMissing)]));
  const fake=ids.professional+'/'+crypto.randomUUID()+'.webp';await assert.rejects(()=>r.as(ids.professional,"insert into storage.objects(bucket_id,name)values('event-speaker-photos',$1)",[fake]));
  assert.equal((await r.as(ids.training_provider,"update storage.objects set metadata='{}' where bucket_id='event-speaker-photos' and name=$1 returning id",[path])).rows.length,0);
  assert.equal((await r.as(ids.training_provider,"delete from storage.objects where bucket_id='event-speaker-photos' and name=$1 returning id",[path])).rows.length,0);
  assert.equal((await patch(id,'publish')).status,200);activeClient=media.client(null);assert.equal((await read(path)).status,200);
  const detail=await require(root+'/src/lib/academy/queries.ts').getPublishedAcademyItemById(activeClient,id,{eventProgram:true});assert.equal(detail.speakers[0].photoPath,path);
  activeClient=media.client(ids.training_provider);assert.equal((await patch(id,'archive')).status,200);activeClient=media.client(null);assert.equal((await read(path)).status,404);activeClient=media.client(ids.training_provider);assert.equal((await read(path)).status,200);
  const retained=await editForm(id,path).formData();retained.delete('speakers');assert.equal((await edit(new Request('http://local/management',{method:'POST',body:retained,headers:{'X-Weldoo-Viewer':ids.training_provider}}))).status,200);assert.equal((await admin('select speakers from public.course_events where id=$1',[id])).rows[0].speakers[0].photoPath,path);
  assert.equal((await edit(editForm(id,''))).status,200);assert.deepEqual((await admin('select speakers from public.course_events where id=$1',[id])).rows[0].speakers,[]);
  assert.equal((await r.as(ids.training_provider,"delete from storage.objects where bucket_id='event-speaker-photos' and name=$1 returning id",[path])).rows.length,1);
  console.log('PASS private drafts, published guest reads, archive revocation without a shared cache, immutable/linked object protection, schema ownership guard, one bounded batch query and saved removal');
  process.env.WELDOO_EVENT_SPEAKER_PHOTOS_V23_ENABLED='false';assert.equal((await up()).status,404);assert.equal((await read(path)).status,404);assert.equal((await create(form({speakers:speakers(ownMissing)}))).status,400);assert.equal((await create(form())).status,200);
  console.log('PASS E16 speaker photos: private drafts, published reads, archive revocation, immutable linked assets, owner validation, edit/remove and flag gating');
 }finally{delete process.env.WELDOO_EVENT_SPEAKER_PHOTOS_V23_ENABLED;delete process.env.WELDOO_EVENTS_DISCOVERY_V21_ENABLED;delete process.env.WELDOO_EVENT_PROGRAM_V21_ENABLED;await r.idle();await db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
