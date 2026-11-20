/* eslint-disable @typescript-eslint/no-require-imports -- Isolated database, actual queries and API. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript'),root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let client;Module._load=function(n,...a){if(n==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>client};return load.call(this,n,...a)};
(async()=>{const r=await require('./test-support/messages-db.cjs').createMessagesDb(),{db,ids}=r;
try{await db.exec(fs.readFileSync('src/db/migrations/0067_message_preferences_v23.sql','utf8'));process.env.WELDOO_MESSAGE_PREFERENCES_V23_ENABLED='true';
const sent=await r.as(ids.professional,'select * from send_direct_message($1,$2)',[ids.company,'Original private message']),id=sent.rows[0].conversation_id;
const {getMessagesInbox}=require('../src/lib/messages/queries.ts'),{PATCH}=require('../src/app/api/messages/conversations/[conversationId]/preferences/route.ts');
function actor(who){client=r.client(who);client.rpc=async(_name,args)=>{try{return{data:(await r.as(who,'select set_conversation_preference_v23($1,$2,$3)',[args.target_conversation,args.preference,args.enabled])).rows,error:null}}catch(error){return{data:null,error}}};}
const request=(body,origin='http://local')=>new Request('http://local/api/messages/preferences',{method:'PATCH',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)}),ctx={params:Promise.resolve({conversationId:id})};
actor(ids.professional);assert.equal((await PATCH(request({action:'star',enabled:true}),ctx)).status,200);assert.equal((await getMessagesInbox(r.client(ids.professional),ids.professional))[0].starred,true);assert.equal((await getMessagesInbox(r.client(ids.company),ids.company))[0].starred,false);
assert.equal((await PATCH(request({action:'star',enabled:true},'http://foreign'),ctx)).status,403);
actor(ids.other);assert.equal((await PATCH(request({action:'delete'}),ctx)).status,404);
actor(null);assert.equal((await PATCH(request({action:'delete'}),ctx)).status,401);
actor(ids.professional);assert.equal((await PATCH(request({action:'delete'}),ctx)).status,200);assert.equal((await getMessagesInbox(r.client(ids.professional),ids.professional)).length,0);assert.equal((await getMessagesInbox(r.client(ids.company),ids.company))[0].messages.length,1);
await r.as(ids.company,'select * from send_direct_message($1,$2)',[ids.professional,'New message after deletion']);const reopened=await getMessagesInbox(r.client(ids.professional),ids.professional);assert.equal(reopened.length,1);assert.deepEqual(reopened[0].messages.map(m=>m.body),['New message after deletion']);assert.equal((await getMessagesInbox(r.client(ids.company),ids.company))[0].messages.length,2);
process.env.WELDOO_MESSAGE_PREFERENCES_V23_ENABLED='false';assert.equal((await PATCH(request({action:'star',enabled:true}),ctx)).status,409);
console.log('PASS star isolation, authenticated ownership, origin guard, deletion per member, peer preservation, new-message resurfacing without old history, rollout gate');
}finally{await db.close();}})().catch(e=>{console.error(e);process.exitCode=1});
