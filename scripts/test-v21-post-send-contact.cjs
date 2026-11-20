/* eslint-disable @typescript-eslint/no-require-imports -- Actual routes, queries and RLS against disposable PostgreSQL. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript'),root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let serverClient;
Module._load=function(n,...a){if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>serverClient};return load.call(this,n,...a)};
(async()=>{
 const r=await require('./test-support/messages-db.cjs').createMessagesDb(),{db,ids}=r;
 try {
 for(const f of ['0019_network_mutual_connections.sql','0020_direct_message_continuity.sql','0021_network_mutual_member_identity.sql'])await db.exec(fs.readFileSync('src/db/migrations/'+f,'utf8'));
 const post='55000000-0000-4000-8000-000000000001';
 await db.query("insert into posts(id,author_profile_id,body,status)values($1,$2,'Local shared publication','published')",[post,ids.company]);
 const route=require('../src/app/api/feed/posts/[postId]/share/route.ts');
 const contacts=require('../src/app/api/feed/posts/[postId]/share/contacts/route.ts');
 const {getMessagesInbox}=require('../src/lib/messages/queries.ts');
 const {sharedPostId,sharedPostMessage}=require('../src/lib/messages/shared-post.ts');
 const ctx={params:Promise.resolve({postId:post})};
 const req=recipients=>new Request('http://local/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({recipients})});
 for(const actor of [ids.professional,ids.company,ids.training_provider]) {
 serverClient=r.client(actor);
 assert.equal((await route.GET(new Request('http://local'),ctx)).status,200);
 const found=await (await contacts.GET(new Request('http://local/api?q=connected'))).json();assert.equal(found.members.length,1);
 assert.equal((await route.POST(req([ids.connected]),ctx)).status,200);
 const inbox=await getMessagesInbox(r.client(ids.connected),ids.connected);
 const delivered=inbox.flatMap(c=>c.messages).find(m=>m.sender_profile_id===actor&&sharedPostId(m.body)===post);
 assert.ok(delivered);assert.equal(delivered.sharedPost.body,'Local shared publication');
 }
 serverClient=r.client(ids.professional);
 let before=(await r.as(ids.professional,'select count(*)::int n from messages')).rows[0].n;
 for(const targets of [[],[ids.pending],[ids.rejected],[ids.inactive],[ids.professional],[ids.connected,ids.pending],[ids.connected,ids.connected]])assert.ok((await route.POST(req(targets),ctx)).status>=400);
 assert.equal((await r.as(ids.professional,'select count(*)::int n from messages')).rows[0].n,before);
 serverClient=r.client(null);assert.equal((await route.POST(req([ids.connected]),ctx)).status,401);
 // Multi-recipient send and independent direct threads.
 serverClient=r.client(ids.professional);let multi=await (await route.POST(req([ids.connected,ids.company]),ctx)).json();assert.ok(multi.results.every(x=>x.state==='sent'));
 await r.as(ids.company,"update posts set status='draft' where id=$1",[post]);
 const hidden=(await getMessagesInbox(r.client(ids.connected),ids.connected)).flatMap(c=>c.messages).filter(m=>sharedPostId(m.body));assert.ok(hidden.every(m=>m.sharedPost===null));
 serverClient=r.client(ids.professional);assert.equal((await route.POST(req([ids.connected]),ctx)).status,404);
 await r.as(ids.company,"update posts set status='published' where id=$1",[post]);
 // Unconfirmed first delivery stops the remainder; no automatic retry.
 serverClient=r.client(ids.professional);let attempts=0;serverClient.rpc=()=>({single(){attempts++;return Promise.resolve({data:null,error:{code:'XX000'}})}});
 const unknown=await (await route.POST(req([ids.connected,ids.company]),ctx)).json();assert.deepEqual(unknown.results.map(x=>x.state),['unconfirmed','not_sent']);assert.equal(attempts,1);
 // More than one page of eligible contacts; max-eight limit is server-side too.
 await db.exec("reset role");
 const extras=[];
 for(let i=0;i<21;i++){const id='66000000-0000-4000-8000-'+String(i).padStart(12,'0');extras.push(id);await db.query('insert into auth.users(id)values($1)',[id]);await db.query("insert into profiles(id,profile_type,status,display_name,onboarding_completed)values($1,'professional','active',$2,true)",[id,'Extra contact '+i]);await db.query("insert into connections(requester_profile_id,recipient_profile_id,status)values($1,$2,'accepted')",[ids.professional,id]);}
 serverClient=r.client(ids.professional);
 const first=await(await contacts.GET(new Request('http://local?q=Extra&page=1'))).json();const second=await(await contacts.GET(new Request('http://local?q=Extra&page=2'))).json();
 assert.equal(first.members.length,20);assert.equal(first.hasMore,true);assert.equal(second.members.length,1);assert.equal(second.hasMore,false);
 assert.equal((await route.POST(req(extras.slice(0,9)),ctx)).status,400);
 assert.equal(sharedPostId('Shared a post: https://evil.example/posts/'+post),null);
 assert.equal(sharedPostId(sharedPostMessage(post)),post);
 console.log('PASS real share routes, three roles, recipient inbox cards, multiselect, invalid/foreign targets, no prevalidation side effects, hidden originals, uncertain delivery and strict link parser.');
 } finally {await db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
