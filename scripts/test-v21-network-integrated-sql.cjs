/* eslint-disable @typescript-eslint/no-require-imports -- Actual PostgreSQL, routes, query boundaries, RPCs and RLS for N05. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript'),root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let serverClient;
Module._load=function(n,...a){if(n==='@/lib/notifications/events')return{publishNotificationEvent:async()=>{}};if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>serverClient};return load.call(this,n,...a)};
(async()=>{const r=await require('./test-support/messages-db.cjs').createMessagesDb(),{db,ids}=r;
 const {getNetworkDirectoryPage,getNetworkInvitations,getConnectionActionState}=require('../src/lib/network/queries.ts');
 const {acceptedMembersPage}=require('../src/lib/network/accepted-members.ts');
 const {getOwnProfileTabData}=require('../src/lib/profile/own-tab-queries.ts');
 const {searchMessageRecipients,getMessagesInbox}=require('../src/lib/messages/queries.ts');
 const {resolveMessageEntry}=require('../src/lib/messages/entry.ts');
 const connect=require('../src/app/api/network/connections/route.ts').POST;
 const connection=require('../src/app/api/network/connections/[connectionId]/route.ts');
 const send=require('../src/app/api/messages/conversations/route.ts').POST;
 const req=(body,method='POST')=>new Request('http://local/api',{method,body:JSON.stringify(body),headers:{'Content-Type':'application/json'}});
 const ctx=connectionId=>({params:Promise.resolve({connectionId})});
 async function request(actor,target){serverClient=r.client(actor);const response=await connect(req({recipientProfileId:target}));assert.equal(response.status,200,await response.clone().text());return(await response.json()).connectionId}
 async function act(actor,id,action){serverClient=r.client(actor);const response=await connection.PATCH(req({action},'PATCH'),ctx(id));assert.equal(response.status,200,await response.clone().text())}
 try{
  for(const name of ['0019_network_mutual_connections.sql','0020_direct_message_continuity.sql','0021_network_mutual_member_identity.sql'])await db.exec(fs.readFileSync('src/db/migrations/'+name,'utf8'));
  await db.query("insert into public.connections(requester_profile_id,recipient_profile_id,status)values($1,$2,'accepted')",[ids.other,ids.connected]);
  process.env.WELDOO_NETWORK_MUTUALS_V21_ENABLED='true';
  process.env.WELDOO_PROFILE_SKILLS_V21_ENABLED='true';
  for(const [actor,role]of [[ids.professional,'professional'],[ids.company,'company'],[ids.training_provider,'training_provider']]){
   const client=r.client(actor),target=ids.other;
   let directory=await getNetworkDirectoryPage(client,1,{},actor);assert.ok(directory.items.every(i=>i.targetProfileId!==actor));
   assert.ok(!(await acceptedMembersPage(client,actor,1,20)).members.some(m=>m.id===target));
   assert.ok(!(await searchMessageRecipients(client,actor,'Local other')).some(m=>m.id===target));
   const before=(await getNetworkInvitations(client,actor)).sentCount;
   let id=await request(actor,target);assert.equal((await getNetworkInvitations(client,actor)).sentCount,before+1);
   assert.ok((await getNetworkInvitations(r.client(target),target)).received.some(i=>i.connectionId===id));
   await act(actor,id,'cancel');assert.equal((await getNetworkInvitations(client,actor)).sentCount,before);
   id=await request(actor,target);await act(target,id,'reject');
   id=await request(target,actor);await act(actor,id,'accept');
   assert.equal((await getConnectionActionState(client,actor,target)).connectionStatus,'accepted');
   assert.ok((await acceptedMembersPage(client,actor,1,20)).members.some(m=>m.id===target));
   assert.ok((await searchMessageRecipients(client,actor,'Local other')).some(m=>m.id===target));
   assert.ok(await getOwnProfileTabData(client,actor,role,{tab:'people',pages:{}}));
   assert.equal(await getOwnProfileTabData(r.client(target),actor,role,{tab:'people',pages:{}}),null);
   const log=[];const entry=await resolveMessageEntry(r.client(actor,{log}),actor,{recipient:target},await getMessagesInbox(client,actor));assert.equal(entry.recipient.id,target);assert.ok(log.every(d=>!d.mutation&&!d.rpc));
   serverClient=client;let response=await send(req({recipientProfileId:target,message:'Integrated local sample'}));assert.equal(response.status,200,await response.clone().text());const chat=(await response.json()).conversationId;
   const counts=async()=> (await client.rpc('network_mutual_connections_v21',{target_profile_ids:[ids.connected]})).data.counts[0].count;
   const mutualBefore=await counts();
   serverClient=client;response=await connection.DELETE(new Request('http://local',{method:'DELETE'}),ctx(id));assert.equal(response.status,200);assert.equal(await counts(),mutualBefore-1);
   assert.ok(!(await acceptedMembersPage(client,actor,1,20)).members.some(m=>m.id===target));
   assert.equal((await getMessagesInbox(client,actor)).find(c=>c.id===chat).canReply,false);
   assert.equal((await send(req({recipientProfileId:target,message:'stale'}))).status,403);
   id=await request(actor,target);await act(target,id,'accept');
   serverClient=r.client(target);response=await send(req({recipientProfileId:actor,message:'Reconnected local sample'}));assert.equal(response.status,200,await response.clone().text());assert.equal((await response.json()).conversationId,chat);
   assert.equal((await getMessagesInbox(client,actor)).find(c=>c.id===chat).messages.length,2);assert.equal(await counts(),mutualBefore);
   console.log('PASS integrated '+role+': cancel/reject/accept, own People privacy, recipient eligibility, read-only opening, disconnect/stale send, reconnect reuses history');
  }
  const visitor=r.client(null);assert.equal((await getNetworkInvitations(visitor,null)).receivedCount,0);assert.equal(await getOwnProfileTabData(visitor,ids.professional,'professional',{tab:'people',pages:{}}),null);
  assert.ok((await getNetworkDirectoryPage(visitor,1)).items.length>0);
  serverClient=visitor;assert.equal((await connect(req({recipientProfileId:ids.other}))).status,401);
  for(const flag of ['true','false']){process.env.WELDOO_NETWORK_MUTUALS_V21_ENABLED=flag;const d=await getNetworkDirectoryPage(r.client(ids.professional),1,{},ids.professional);assert.ok(d.items.length);assert.ok(d.items.every(i=>flag==='true'?Number.isInteger(i.mutualCount):i.mutualCount===undefined))}
  console.log('PASS visitor public directory/private People boundary and mutual rollout on/off; actual SQL and handlers, no remote writes');
 }finally{await r.idle();await db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
