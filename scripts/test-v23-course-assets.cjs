/* eslint-disable @typescript-eslint/no-require-imports -- Real cover endpoints, Sharp decoding and PostgreSQL/RLS. Storage binary delivery uses a disposable adapter. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),crypto=require('node:crypto'),sharp=require('sharp'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
let activeClient;
Module._load=function(n,...a){if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>activeClient};return load.call(this,n,...a)};
(async()=>{const r=await require('./test-support/events-db.cjs').createEventsDb(),{db,ids}=r;try{
 await db.exec(fs.readFileSync('src/db/migrations/0023_academy_management_access.sql','utf8'));
 const media=await require('./test-support/event-covers-db.cjs').addEventCovers(r);
 for(const file of ['0025_event_audience_expectations','0026_event_agenda_speakers','0027_event_address','0034_academy_discovery','0044_event_agenda_details_v23','0045_event_speaker_photos_v23','0059_academy_course_program','0062_academy_course_assets'])await db.exec(fs.readFileSync('src/db/migrations/'+file+'.sql','utf8'));
 process.env.WELDOO_ACADEMY_CATALOG_V23_ENABLED='true';
 const upload=require('../src/app/api/academy/covers/route.ts').POST,get=require('../src/app/api/events/covers/[ownerId]/[assetName]/route.ts').GET;
 const png=await sharp({create:{width:1200,height:630,channels:3,background:'#3d3db4'}}).png().toBuffer();
 const up=()=>{const body=new FormData();body.set('cover',new File([png],'course.png',{type:'image/png'}));return upload(new Request('http://local/upload',{method:'POST',body}));};
 const read=path=>{const[ownerId,assetName]=path.split('/');return get(new Request('http://local/media'),{params:Promise.resolve({ownerId,assetName})});};
 for(const [actor,status] of [[null,401],[ids.professional,403],[ids.inactive,403]]){activeClient=media.client(actor);assert.equal((await up()).status,status);}
 for(const actor of [ids.company,ids.training_provider]){activeClient=media.client(actor);const result=await up();assert.equal(result.status,200);const path=(await result.json()).path;assert.equal((await read(path)).status,200);activeClient=media.client(null);assert.equal((await read(path)).status,404);
 if(actor===ids.training_provider){await r.as(actor,'update course_events set cover_path=$2 where id=$1',[ids.course,path]);assert.equal((await read(path)).status,200);await r.as(actor,"update course_events set status='draft' where id=$1",[ids.course]);assert.equal((await read(path)).status,404);}
 }
 await assert.rejects(r.as(ids.professional,"insert into storage.objects(bucket_id,name)values('event-covers',$1)",[ids.professional+'/'+crypto.randomUUID()+'.webp']));
 activeClient=media.client(ids.training_provider);
 const photoBody=new FormData();photoBody.set('photo',new File([png],'speaker.png',{type:'image/png'}));
 const photoResponse=await require('../src/app/api/academy/speaker-photos/route.ts').POST(new Request('http://local/photo',{method:'POST',body:photoBody}));assert.equal(photoResponse.status,200);const photo=(await photoResponse.json()).path;
 await r.as(ids.training_provider,'update course_events set speakers=$2 where id=$1',[ids.draftCourse,JSON.stringify([{name:'Course instructor',role:'Instructor',photoPath:photo}])]);
 assert.equal((await r.as(null,"select name from storage.objects where bucket_id='event-speaker-photos' and name=$1",[photo])).rows.length,0);
 await r.as(ids.training_provider,"update course_events set status='published' where id=$1",[ids.draftCourse]);
 assert.equal((await r.as(null,"select name from storage.objects where bucket_id='event-speaker-photos' and name=$1",[photo])).rows.length,1);
 console.log('PASS A18 School/Company course uploads, member rejection, private previews, published course media and draft revocation');
}finally{await r.idle();await db.close()}})().catch(e=>{console.error(e);process.exitCode=1});
