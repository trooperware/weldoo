/* eslint-disable @typescript-eslint/no-require-imports -- Actual routes against disposable PostgreSQL. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript'),root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let serverClient;
Module._load=function(n,...a){if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>serverClient};return load.call(this,n,...a)};
(async()=>{const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb(),{db,ids}=r;try{
 await db.exec(fs.readFileSync("src/db/migrations/0036_feed_reposts.sql","utf8"));
 const create=require('../src/app/api/feed/posts/route.ts'),update=require('../src/app/api/feed/posts/[postId]/route.ts');
 const {getFeedPage}=require('../src/lib/feed/queries.ts'),{loadSharedPostPreviews}=require('../src/lib/messages/shared-post-preview.ts');
 const req=(body,images=[],method='POST')=>{const form=new FormData();form.set('body',body);form.set('imageUrls',JSON.stringify(images));return new Request('http://local',{method,body:form})};
 const images=['https://local.example/one.png','https://local.example/two.png'];
 for(const actor of [ids.professional,ids.company,ids.training_provider]){
 serverClient=r.client(actor);assert.equal((await create.POST(req('',images))).status,200);
 const feed=await getFeedPage(1,actor);const post=feed.items.find(item=>item.post.author_profile_id===actor&&item.post.body.trim()==='').post;
 assert.deepEqual(post.image_urls,images);assert.equal(post.body,' ');
 const ctx={params:Promise.resolve({postId:post.id})};
 assert.equal((await update.PATCH(req('  ',[images[0]],'PATCH'),ctx)).status,200);
 assert.equal((await update.PATCH(req('',[],'PATCH'),ctx)).status,400);
 assert.equal((await update.PATCH(req('Caption',[],'PATCH'),ctx)).status,200);
 assert.equal((await update.PATCH(req('',images,'PATCH'),ctx)).status,200);
 const preview=(await loadSharedPostPreviews(serverClient,[post.id])).get(post.id);assert.equal(preview.body,'');assert.equal(preview.image,images[0]);
 }
 serverClient=r.client(ids.professional);
 for(const body of ['', '   '])assert.equal((await create.POST(req(body))).status,400);
 assert.equal((await create.POST(req('x'.repeat(1001),images))).status,400);
 assert.equal((await create.POST(req('',Array(13).fill(images[0])))).status,400);
 assert.equal((await create.POST(req('', ['not-a-url']))).status,400);
 assert.equal((await create.POST(req('Text-only post'))).status,200);
 serverClient=r.client(null);assert.equal((await create.POST(req('',images))).status,401);
 console.log('PASS photo-only create/edit/reload/preview for three roles, last-photo guard, text-only and empty/length/URL/count/guest guards.');
 }finally{await db.close()}})().catch(e=>{console.error(e);process.exitCode=1});
