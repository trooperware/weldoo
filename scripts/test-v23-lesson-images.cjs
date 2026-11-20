/* eslint-disable @typescript-eslint/no-require-imports -- Real cover endpoints, Sharp decoding and PostgreSQL/RLS. Storage binary delivery uses a disposable adapter. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),crypto=require('node:crypto'),sharp=require('sharp'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
let activeClient;
Module._load=function(n,...a){if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>activeClient};return load.call(this,n,...a)};
(async()=>{const r=await require('./test-support/events-db.cjs').createEventsDb(),{db,ids}=r;try{
 await db.exec('create role service_role bypassrls');
 await db.exec(fs.readFileSync('src/db/migrations/0023_academy_management_access.sql','utf8'));
 const media=await require('./test-support/event-covers-db.cjs').addEventCovers(r);
 for(const file of ['0025_event_audience_expectations','0026_event_agenda_speakers','0027_event_address','0034_academy_discovery','0044_event_agenda_details_v23','0045_event_speaker_photos_v23','0059_academy_course_program','0060_academy_curriculum','0062_academy_course_assets','0063_academy_lesson_images'])await db.exec(fs.readFileSync('src/db/migrations/'+file+'.sql','utf8'));
 process.env.WELDOO_ACADEMY_CATALOG_V23_ENABLED='true';
 const upload=require('../src/app/api/academy/lesson-images/route.ts').POST,get=require('../src/app/api/academy/lesson-images/[ownerId]/[assetName]/route.ts').GET;
 const png=await sharp({create:{width:600,height:400,channels:3,background:'#42b8d4'}}).png().toBuffer();
 const up=()=>{const body=new FormData();body.set('image',new File([png],'lesson.png',{type:'image/png'}));return upload(new Request('http://local/upload',{method:'POST',body}));};
 const read=path=>{const[ownerId,assetName]=path.split('/');return get(new Request('http://local/media'),{params:Promise.resolve({ownerId,assetName})});};
 activeClient=media.client(ids.professional);assert.equal((await up()).status,403);
 activeClient=media.client(ids.company);const foreign=(await (await up()).json()).path;
 activeClient=media.client(ids.training_provider);const response=await up();assert.equal(response.status,200);const path=(await response.json()).path;assert.equal((await read(path)).status,200);
 activeClient=media.client(null);assert.equal((await read(path)).status,404);
 const chapters=img=>JSON.stringify([{id:'intro',title:'Intro',lessons:[{id:'image',title:'Image',blocks:[{type:'image',img:'/api/academy/lesson-images/'+img}]}]}]);
 await assert.rejects(r.as(ids.training_provider,'insert into course_curricula(course_id,chapters)values($1,$2)',[ids.course,chapters(foreign)]));
 await r.as(ids.training_provider,'insert into course_curricula(course_id,chapters)values($1,$2)',[ids.course,chapters(path)]);
 assert.equal((await read(path)).status,200);
 await r.as(ids.training_provider,"update course_events set status='draft' where id=$1",[ids.course]);assert.equal((await read(path)).status,404);
 console.log('PASS A22 image upload, owner preview, unpublished privacy, published curriculum read and cross-owner asset rejection');
}finally{await r.idle();await db.close()}})().catch(e=>{console.error(e);process.exitCode=1});
