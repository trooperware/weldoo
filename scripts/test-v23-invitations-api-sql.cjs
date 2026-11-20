/* eslint-disable @typescript-eslint/no-require-imports -- Actual private invitation API, SQL/RLS and active session boundary. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript'),root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let client;Module._load=function(n,...a){if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>client};return load.call(this,n,...a)};
(async()=>{
 const r=await require('./test-support/profile-tabs-db.cjs').createReviewDb(),{db,ids}=r;
 try{
  const {GET}=require(root+'/src/app/api/network/invitations/route.ts');const get=query=>GET(new Request('https://local.example/api/network/invitations?'+query));
  for(const owner of [ids.professional,ids.company,ids.training_provider])await db.query("insert into connections(requester_profile_id,recipient_profile_id,status,message)values($1,$2,'pending','Private received note')",[ids.other,owner]);
  for(const actor of [ids.professional,ids.company,ids.training_provider]){
   client=r.client(actor);
   for(const mode of ['received','sent']){const response=await get('tab='+mode+'&profileId='+ids.other);assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'private, no-store');const body=await response.json();assert.equal(body.mode,mode);assert.equal(body.items.length,1);assert.notEqual(body.items[0].profileId,actor);}
  }
  await r.idle();await db.exec('reset role');
  for(let i=1;i<=21;i++){
   const actor='99000000-0000-4000-8000-'+String(i).padStart(12,'0');await db.query('insert into auth.users values($1)',[actor]);await db.query("insert into profiles(id,profile_type,status,display_name,onboarding_completed)values($1,'professional','active',$2,true)",[actor,'Review sender '+i]);await db.query("insert into connections(requester_profile_id,recipient_profile_id,status)values($1,$2,'pending')",[actor,ids.professional]);
  }
  client=r.client(ids.professional);const a=await(await get('page=1')).json(),b=await(await get('page=2')).json();assert.deepEqual([a.items.length,b.items.length],[20,2]);assert.equal(new Set([...a.items,...b.items].map(i=>i.connectionId)).size,22);
  for(const query of ['tab=saved','tab=sent&tab=received','page=0','page=10001','page=1&page=2'])assert.equal((await get(query)).status,400);
  client=r.client(null);assert.equal((await get('')).status,401);client=r.client(ids.inactive);assert.equal((await get('')).status,403);client=r.client(ids.professional,{failTable:'connections'});assert.equal((await get('')).status,503);
  console.log('PASS private invitation API: three roles/directions, session-scoped notes, no-store, stable 20/2 unique paging, guest/inactive/invalid/failure handling.');
 }finally{await r.idle();await db.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
