/* eslint-disable @typescript-eslint/no-require-imports -- Actual PostgreSQL, routes, query boundaries, RPCs and RLS for N07. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript'),root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let serverClient;
Module._load=function(n,...a){if(n==='@/lib/notifications/events')return{publishNotificationEvent:async()=>{}};if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>serverClient};return load.call(this,n,...a)};
(async()=>{
 const r=await require('./test-support/messages-db.cjs').createMessagesDb(),{db,ids}=r;
 const {loadMemberIdentities}=require('../src/lib/network/accepted-members.ts');
 const {getOwnProfileTabData}=require('../src/lib/profile/own-tab-queries.ts');
 const {searchMessageRecipients}=require('../src/lib/messages/queries.ts');
 const {readMutualConnections}=require('../src/lib/network/mutual-connections.ts');
 const {GET}=require('../src/app/api/network/mutual-connections/route.ts');
 const migration=name=>db.exec(fs.readFileSync('src/db/migrations/'+name,'utf8'));
 async function admin(sql,values=[]){await r.idle();await db.exec('reset role');return db.query(sql,values)}
 async function raw(actor,targets=[ids.connected],detail=ids.connected,page=1){return(await r.as(actor,'select public.network_mutual_connections_v21($1::uuid[],$2::uuid,$3::integer) as result',[targets,detail,page])).rows[0].result}
 const preflight=()=>db.exec(fs.readFileSync('src/db/checks/n07-mutual-identity-preflight.sql','utf8'));
 const client=r.client(ids.professional);
 async function compare(target){
  const identity=(await loadMemberIdentities(client,[target])).get(target);
  const result=await readMutualConnections(client,[ids.connected],ids.connected);
  const member=result.members.find(m=>m.profileId===target);assert.ok(identity&&member);
  assert.deepEqual(member,{profileId:target,name:identity.display_name,headline:identity.headline,avatarUrl:identity.avatar_url,href:identity.href});
  const people=await getOwnProfileTabData(client,ids.professional,'professional',{tab:'people',pages:{}}),person=people.people.find(p=>p.id===target);
  assert.equal(person.name,member.name);assert.equal(person.avatarUrl,member.avatarUrl);assert.equal(person.href,member.href);
  const recipient=(await searchMessageRecipients(client,ids.professional,member.name)).find(p=>p.id===target);
  assert.ok(recipient);assert.equal(recipient.display_name,member.name);assert.equal(recipient.avatar_url,member.avatarUrl);assert.equal(recipient.href,member.href);
  return member;
 }
 try{
  await migration('0019_network_mutual_connections.sql');await migration('0020_direct_message_continuity.sql');
  await admin('update public.profiles set display_name=$1,avatar_url=$2 where id=$3',['AAA Company Account','https://example.test/company-account.svg',ids.company]);
  await admin('update public.profiles set display_name=$1,avatar_url=$2 where id=$3',['ZZZ School Account','https://example.test/school-account.svg',ids.training_provider]);
  await admin('update public.companies set name=$1,logo_url=$2',['ZZZ Workshop Company','https://example.test/company-logo.svg']);
  await admin('update public.training_providers set name=$1,logo_url=$2',['AAA Centre "TIG", (Barcelona)','https://example.test/school-logo.svg']);
  const legacy=await raw(ids.professional);assert.equal(legacy.members.find(m=>m.profileId===ids.company).name,'AAA Company Account');
  assert.equal((await preflight())[0].rows[0].organisation_identity_revision,false);
  await admin('select 1');await migration('0021_network_mutual_member_identity.sql');
  const ready=await preflight();assert.equal(ready[0].rows[0].organisation_identity_revision,true);assert.equal(ready[0].rows[0].authenticated_can_execute,true);assert.equal(ready[0].rows[0].anonymous_can_execute,false);assert.ok(ready[0].rows[0].function_settings.includes('search_path=""'));assert.equal(ready[1].rows.length,2);assert.ok(ready[2].rows.every(row=>row.rls_enabled));
  const revised=await raw(ids.professional);assert.deepEqual(revised.counts,legacy.counts);assert.deepEqual(revised.members.map(m=>m.profileId),[ids.training_provider,ids.company]);
  for(const target of [ids.company,ids.training_provider]){const m=await compare(target);assert.notEqual(m.profileId,target===ids.company?ids.companyEntity:ids.providerEntity);assert.equal(Object.keys(m).sort().join(','),'avatarUrl,headline,href,name,profileId')}
  // A professional keeps its own name/avatar/profile URL, even if an unrelated
  // entity row exists for that account under deliberately permissive table setup.
  await admin('insert into public.companies(id,owner_profile_id,name)values($1,$2,$3)',['22000000-0000-4000-8000-000000000098',ids.connected,'Wrong type entity']);
  const pro=(await raw(ids.company,[ids.professional],ids.professional)).members.find(m=>m.profileId===ids.connected);
  assert.equal(pro.name,'Local connected');assert.equal(pro.href,'/professionals/'+ids.connected);
  await admin('delete from public.companies where id=$1',['22000000-0000-4000-8000-000000000098']);
  await admin('update public.companies set logo_url=null');assert.equal((await compare(ids.company)).avatarUrl,'https://example.test/company-account.svg');
  await admin('update public.profiles set avatar_url=null where id=$1',[ids.company]);assert.equal((await compare(ids.company)).avatarUrl,null);
  console.log('PASS unique organisation name/logo/entity href matches People and Message; account UUID retained; null logo/avatar fallback; professional identity preserved');
  for(const [table,target,entity]of [['companies',ids.company,ids.companyEntity],['training_providers',ids.training_provider,ids.providerEntity]]){
   const duplicate='22000000-0000-4000-8000-000000000099';
   await admin('insert into public.'+table+'(id,owner_profile_id,name,logo_url)values($1,$2,$3,$4)',[duplicate,target,'Other entity','https://example.test/other.svg']);
   let m=await compare(target);assert.equal((await raw(ids.professional)).counts[0].count,2);assert.equal(m.href,null);assert.equal(m.name,target===ids.company?'AAA Company Account':'ZZZ School Account');
   await admin('delete from public.'+table+' where id=$1',[duplicate]);
   await admin('delete from public.'+table+' where id=$1',[entity]);
   m=await compare(target);assert.equal((await raw(ids.professional)).counts[0].count,2);assert.equal(m.href,null);assert.equal(m.name,target===ids.company?'AAA Company Account':'ZZZ School Account');
   await admin('insert into public.'+table+'(id,owner_profile_id,name,logo_url)values($1,$2,$3,$4)',[entity,target,target===ids.company?'ZZZ Workshop Company':'AAA Centre "TIG", (Barcelona)','https://example.test/restored.svg']);
  }
  console.log('PASS missing/duplicate company and school: account fallback, no arbitrary entity URL and no changed counts');
  for(const [column,value]of [['status','deactivated'],['onboarding_completed',false]]){
   await admin('update public.profiles set '+column+'=$1 where id=$2',[value,ids.company]);
   const result=await raw(ids.professional);assert.equal(result.counts[0].count,1);assert.ok(!result.members.some(m=>m.profileId===ids.company));
   await admin('update public.profiles set '+column+'=$1 where id=$2',[column==='status'?'active':true,ids.company]);
  }
  const names=[];for(let i=1;i<=21;i++){
   const id='99000000-0000-4000-8000-'+String(1000+i).padStart(12,'0');names.push(id);
   await admin('insert into auth.users values($1)',[id]);await admin("insert into public.profiles(id,profile_type,status,display_name,onboarding_completed)values($1,'professional','active',$2,true)",[id,'Common '+String(i===2?1:i).padStart(3,'0')]);
   await admin("insert into public.connections(requester_profile_id,recipient_profile_id,status)values($1,$2,'accepted'),($3,$2,'accepted')",[ids.professional,id,ids.connected]);
  }
  const first=await raw(ids.professional),second=await raw(ids.professional,[ids.connected],ids.connected,2);
  assert.equal(first.counts[0].count,23);assert.equal(first.members.length,20);assert.equal(second.members.length,3);
  assert.deepEqual([...first.members,...second.members].map(m=>m.profileId),[ids.training_provider,...names,ids.company]);
  assert.deepEqual((await raw(ids.professional)).members,first.members);assert.equal((await raw(ids.professional,[ids.connected],ids.connected,3)).members.length,0);
  serverClient=client;process.env.WELDOO_NETWORK_MUTUALS_V21_ENABLED='true';let response=await GET(new Request('http://local/api/network/mutual-connections?profileId='+ids.connected+'&page=2'));assert.equal(response.status,200);assert.equal(response.headers.get('Cache-Control'),'private, no-store');const api=await response.json();assert.equal(api.totalCount,23);assert.deepEqual(api.members,second.members);
  const hidden=await r.as(ids.professional,'select id from public.connections where requester_profile_id=$1 and recipient_profile_id=$2',[ids.company,ids.connected]);assert.equal(hidden.rows.length,0);
  await assert.rejects(raw(null),/permission denied/);await assert.rejects(raw(ids.inactive),/active member/);await assert.rejects(raw(ids.professional,Array(51).fill(ids.connected)),/Invalid/);await assert.rejects(raw(ids.professional,[ids.connected],ids.connected,0),/Invalid/);await assert.rejects(raw(ids.professional,[ids.connected],ids.company),/Invalid/);await assert.rejects(raw(ids.professional,[null]),/Invalid/);
  serverClient=r.client(null);assert.equal((await GET(new Request('http://local/api/network/mutual-connections?profileId='+ids.connected))).status,401);
  serverClient=client;process.env.WELDOO_NETWORK_MUTUALS_V21_ENABLED='false';assert.equal((await GET(new Request('http://local/api/network/mutual-connections?profileId='+ids.connected))).status,503);
  console.log('PASS canonical name ordering before 20/3 pagination, stable UUID tie-break, real API response/cache boundary, unchanged hidden graph/auth/bounds and activation guard');
 }finally{await r.idle();await db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
