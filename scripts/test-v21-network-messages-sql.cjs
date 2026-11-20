/* eslint-disable @typescript-eslint/no-require-imports -- Actual PostgreSQL, routes, query boundaries, RPCs and RLS for N04. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript'),root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let serverClient;
Module._load=function(n,...a){if(n==='@/lib/notifications/events')return{publishNotificationEvent:async()=>{}};if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>serverClient};return load.call(this,n,...a)};
(async()=>{const r=await require('./test-support/messages-db.cjs').createMessagesDb(),{db,ids}=r;
const {getOwnProfileTabData}=require('../src/lib/profile/own-tab-queries.ts');
const {searchMessageRecipients,getMessagesInbox}=require('../src/lib/messages/queries.ts');
const {resolveMessageEntry}=require('../src/lib/messages/entry.ts');
const {POST,GET}=require('../src/app/api/messages/conversations/route.ts');
const reply=require('../src/app/api/messages/conversations/[conversationId]/messages/route.ts').POST;
const read=require('../src/app/api/messages/conversations/[conversationId]/read/route.ts').PATCH;
const remove=require('../src/app/api/network/connections/[connectionId]/route.ts').DELETE;
const req=(data,method='POST')=>new Request('http://local/api/messages',{method,body:typeof data==='string'?data:JSON.stringify(data),headers:{'Content-Type':'application/json'}});
const context=id=>({params:Promise.resolve({conversationId:id})});
try{
 // Legacy multi-member room: it must never be reused as a direct conversation.
 const group=(await db.query('insert into public.message_conversations(created_by_profile_id)values($1)returning id',[ids.professional])).rows[0].id;
 for(const id of [ids.professional,ids.company,ids.training_provider])await db.query('insert into public.message_conversation_participants(conversation_id,profile_id)values($1,$2)',[group,id]);
 const foreign=(await db.query('insert into public.message_conversations(created_by_profile_id)values($1)returning id',[ids.company])).rows[0].id;
 const legacyOwn=(await db.query('insert into public.message_conversations(created_by_profile_id)values($1)returning id',[ids.professional])).rows[0].id;
 for(const [room,a,b]of [[foreign,ids.company,ids.connected],[legacyOwn,ids.professional,ids.company]])for(const id of [a,b])await db.query('insert into public.message_conversation_participants(conversation_id,profile_id)values($1,$2)',[room,id]);
 await db.query('insert into public.messages(conversation_id,sender_profile_id,body)values($1,$2,$3)',[foreign,ids.company,'Private foreign-room sample']);
 // Existing RLS already rejects moving into a foreign room. The new trigger
 // additionally makes identities immutable, independent of future policy edits.
 await assert.rejects(r.as(ids.professional,'update public.message_conversation_participants set conversation_id=$1 where conversation_id=$2 and profile_id=$3 returning id',[foreign,legacyOwn,ids.professional]));
 assert.equal((await r.as(ids.professional,'select body from public.messages where conversation_id=$1',[foreign])).rows.length,0);
 // The legacy creator policy does allow adding a third participant. Prove it in
 // this disposable database, then restore the room before applying the fix.
 assert.equal((await r.as(ids.professional,'insert into public.message_conversation_participants(conversation_id,profile_id)values($1,$2)returning id',[legacyOwn,ids.connected])).rows.length,1);
 await db.exec('reset role');await db.query('delete from public.message_conversation_participants where conversation_id=$1 and profile_id=$2',[legacyOwn,ids.connected]);
 const preflight=fs.readFileSync('src/db/checks/n04-message-preflight.sql','utf8');
 assert.equal((await db.exec(preflight))[1].rows[0].participant_identity_guard_enabled,false);
 await db.exec(fs.readFileSync('src/db/migrations/0020_direct_message_continuity.sql','utf8'));
 const checks=await db.exec(preflight);assert.equal(checks[0].rows[0].authenticated_can_send,true);assert.equal(checks[0].rows[0].anonymous_can_send,false);assert.equal(checks[1].rows[0].participant_identity_guard_enabled,true);assert.ok(checks[2].rows.every(r=>r.rls_enabled));
 const metadata=(await db.query("select has_function_privilege('anon',oid,'execute') as anon,proconfig from pg_proc where proname='send_direct_message'")).rows[0];assert.equal(metadata.anon,false);assert.ok(metadata.proconfig.includes('search_path=""'));
 for(const actor of [ids.professional,ids.company,ids.training_provider]){
  serverClient=r.client(actor);const recipient=ids.connected;const previous=(await getMessagesInbox(serverClient,actor)).find(c=>c.canReply&&c.otherParticipant?.id===recipient)?.messages.length??0;let response=await POST(req({recipientProfileId:recipient,message:'Local first message'}));assert.equal(response.status,200,await response.clone().text());const a=await response.json();
  response=await POST(req({recipientProfileId:recipient,message:'Local second message'}));assert.equal(response.status,200);assert.equal((await response.json()).conversationId,a.conversationId);
  const inbox=await getMessagesInbox(serverClient,actor);const thread=inbox.find(c=>c.id===a.conversationId);assert.equal(thread.messages.length,previous+2);assert.equal(thread.canReply,true);
  const entry=await resolveMessageEntry(serverClient,actor,{recipient},inbox);assert.equal(entry.conversationId,a.conversationId);assert.equal(entry.recipient,null);
  const other=actor===ids.professional?ids.company:ids.professional;const draft=await resolveMessageEntry(serverClient,actor,{recipient:other},inbox);if(actor!==ids.training_provider)assert.equal(draft.conversationId,legacyOwn);else assert.equal(draft.recipient.id,other);
  console.log('PASS '+actor.slice(-1)+': real API sends, existing conversation reused, accepted People/Message identity');
 }
 serverClient=r.client(ids.professional);let response=await POST(req({recipientProfileId:ids.company,message:'Private direct company message'}));assert.equal(response.status,200,await response.clone().text());const direct=(await response.json()).conversationId;assert.notEqual(direct,group);
 const rows=await r.as(ids.professional,'select profile_id from public.message_conversation_participants where conversation_id=$1',[direct]);assert.equal(rows.rows.length,2);
 // Same direct room when approached from the other participant.
 serverClient=r.client(ids.company);response=await POST(req({recipientProfileId:ids.professional,message:'Reply from company'}));assert.equal((await response.json()).conversationId,direct);
 // Direct API and raw SQL both reject third parties and membership moves.
 await assert.rejects(r.as(ids.professional,'insert into public.message_conversation_participants(conversation_id,profile_id)values($1,$2)',[direct,ids.training_provider]));
 await assert.rejects(r.as(ids.professional,'update public.message_conversation_participants set conversation_id=$1 where conversation_id=$2 and profile_id=$3',[foreign,direct,ids.professional]), /identity cannot change/);
 await assert.rejects(r.as(ids.professional,'update public.message_conversation_participants set profile_id=$1 where conversation_id=$2 and profile_id=$3',[ids.other,direct,ids.professional]));
 serverClient=r.client(ids.other);assert.equal((await GET()).status,200);assert.equal((await getMessagesInbox(serverClient,ids.other)).length,0);assert.equal((await reply(req({message:'forged'}),context(direct))).status,404);assert.equal((await read(new Request('http://local',{method:'PATCH'}),context(direct))).status,404);
 assert.equal((await r.as(ids.other,'select id from public.messages where conversation_id=$1',[direct])).rows.length,0);
 await assert.rejects(r.as(ids.other,'insert into public.messages(conversation_id,sender_profile_id,body)values($1,$2,$3)',[direct,ids.professional,'Forged sender']));
 serverClient=r.client(null);assert.equal((await POST(req({recipientProfileId:ids.company,message:'no'}))).status,401);await assert.rejects(r.as(null,'select * from public.send_direct_message($1,$2)',[ids.company,'no']));
 serverClient=r.client(ids.professional);for(const data of ['{',null,{recipientProfileId:42,message:'x'},{recipientProfileId:ids.company,message:42},{recipientProfileId:ids.company,message:' '},{recipientProfileId:ids.company,message:'x'.repeat(4001)},{recipientProfileId:ids.professional,message:'self'}])assert.equal((await POST(req(data))).status,400);
 assert.equal((await POST(req({recipientProfileId:ids.pending,message:'pending'}))).status,403);assert.equal((await POST(req({recipientProfileId:ids.inactive,message:'inactive'}))).status,403);
 assert.equal((await reply(req({message:'valid'}),context('not-uuid'))).status,400);
 // A failed read marker after a committed reply must still report a successful send.
 serverClient=r.client(ids.professional,{failReadMarker:true});response=await reply(req({message:'Saved even if read marker fails'}),context(direct));assert.equal(response.status,200,await response.clone().text());
 serverClient=r.client(ids.professional);let inbox=await getMessagesInbox(serverClient,ids.professional);assert.ok(inbox.find(c=>c.id===direct).messages.some(m=>m.body==='Saved even if read marker fails'));
 const invalid=await resolveMessageEntry(serverClient,ids.professional,{conversation:ids.other},inbox);assert.ok(invalid.error);assert.equal(invalid.conversationId,null);
 assert.ok((await resolveMessageEntry(serverClient,ids.professional,{recipient:[ids.company,ids.connected]},inbox)).error);
 const before=await getOwnProfileTabData(serverClient,ids.professional,'professional',{tab:'people',pages:{}});const connection=before.people.find(p=>p.id===ids.company).connectionId;
 const removed=await remove(new Request('http://local',{method:'DELETE'}),{params:Promise.resolve({connectionId:connection})});assert.equal(removed.status,200);
 const after=await getOwnProfileTabData(serverClient,ids.professional,'professional',{tab:'people',pages:{}});assert.ok(!after.people.some(p=>p.id===ids.company));
 assert.ok(!(await searchMessageRecipients(serverClient,ids.professional)).some(p=>p.id===ids.company));
 inbox=await getMessagesInbox(serverClient,ids.professional);assert.equal(inbox.find(c=>c.id===direct).canReply,false);assert.ok(inbox.find(c=>c.id===direct).messages.length>0);
 assert.equal((await reply(req({message:'stale draft'}),context(direct))).status,403);assert.equal((await POST(req({recipientProfileId:ids.company,message:'stale compose'}))).status,403);
 await assert.rejects(r.as(ids.professional,'select * from public.send_direct_message($1,$2)',[ids.company,'SQL after removal']));
 await assert.rejects(r.as(ids.professional,'insert into public.messages(conversation_id,sender_profile_id,body)values($1,$2,$3)',[direct,ids.professional,'SQL reply after removal']));
 assert.ok((await read(new Request('http://local',{method:'PATCH'}),context(direct))).status===200);
 serverClient=r.client(ids.other);assert.equal((await remove(new Request('http://local',{method:'DELETE'}),{params:Promise.resolve({connectionId:connection})})).status,409);
 await r.idle();await db.exec('reset role');
 serverClient=r.client(ids.inactive);assert.equal((await POST(req({recipientProfileId:ids.professional,message:'inactive sender'}))).status,403);
 await assert.rejects(r.as(ids.inactive,'select * from public.send_direct_message($1,$2)',[ids.professional,'inactive sender']));
 await r.idle();await db.exec('reset role');await db.query('update public.profiles set onboarding_completed=false where id=$1',[ids.connected]);
 serverClient=r.client(ids.connected);assert.equal((await POST(req({recipientProfileId:ids.professional,message:'incomplete sender'}))).status,403);
 await assert.rejects(r.as(ids.connected,'select * from public.send_direct_message($1,$2)',[ids.professional,'incomplete sender']));
 await r.idle();await db.exec('reset role');await db.query('update public.profiles set onboarding_completed=true where id=$1',[ids.connected]);
 // More than a thousand accepted rows, with inactive rows at the start: no
 // underfilled pages and no silent loss at the per-response row limit.
 await db.exec("insert into auth.users select md5('n04-'||i)::uuid from generate_series(1,1220)i; insert into public.profiles(id,profile_type,status,display_name,onboarding_completed)select md5('n04-'||i)::uuid,'professional',case when i>1005 then 'deactivated'::public.profile_status else 'active'::public.profile_status end,'Paged member '||i,true from generate_series(1,1220)i");
 await db.query("insert into public.connections(requester_profile_id,recipient_profile_id,status,created_at) select $1,md5('n04-'||i)::uuid,'accepted','2026-12-01'::timestamptz+i*interval '1 second' from generate_series(1,1220)i",[ids.professional]);
 const first=await getOwnProfileTabData(r.client(ids.professional),ids.professional,'professional',{tab:'people',pages:{}});const last=await getOwnProfileTabData(r.client(ids.professional),ids.professional,'professional',{tab:'people',pages:{people:51}});assert.equal(first.people.length,20);assert.equal(first.peopleHasMore,true);assert.ok(last.people.length>0);assert.ok(!last.people.some(p=>first.people.some(q=>q.id===p.id)));
 await r.idle();await db.exec('reset role');const exact='Name, (literal) "quote" %_';await db.query("update public.profiles set display_name=$1 where id=md5('n04-1')::uuid",[exact]);const literal=await searchMessageRecipients(r.client(ids.professional),ids.professional,exact);assert.equal(literal.length,1);assert.equal(literal[0].display_name,exact);
 console.log('PASS SQL/API: three roles, two-sided reuse, group exclusion, immutable members, no third participant, guest/outsider/self/invalid/stale denial, removal preserves history and blocks sends, read-marker recovery, 1220-edge active pagination and literal recipient search');
}finally{await r.idle();await db.close()}})().catch(error=>{console.error(error);process.exitCode=1});
