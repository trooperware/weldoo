/* eslint-disable @typescript-eslint/no-require-imports -- Disposable PostgreSQL database for the current migration chain. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=process.env.PGLITE_PACKAGE_PATH??path.dirname(path.dirname(require.resolve('@electric-sql/pglite')));
const {PGlite}=require(base),{pgcrypto}=require(base+'/dist/contrib/pgcrypto.cjs'),{pg_trgm}=require(base+'/dist/contrib/pg_trgm.cjs');
async function openDb(){
 const db=new PGlite({extensions:{pgcrypto,pg_trgm}});
 try{
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
 create publication supabase_realtime;create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('review.uid',true),'')::uuid$$;
 create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,owner uuid,owner_id text,metadata jsonb,unique(bucket_id,name));
 alter table storage.objects enable row level security;
 create function storage.foldername(text) returns text[] language sql immutable as $$select string_to_array($1,'/')$$;
 grant usage on schema auth,storage to anon,authenticated,service_role;
 grant select on storage.buckets to anon,authenticated;
 grant select,insert,update,delete on storage.objects to anon,authenticated;
 alter default privileges in schema public grant select,insert,update,delete on tables to authenticated;
 alter default privileges in schema public grant select on tables to anon;`);
 const member=async (id,role='professional')=>{
   await db.query('insert into auth.users values($1)',[id]);
   await db.query("insert into profiles(id,display_name,profile_type,onboarding_completed,status) values($1,'Test member',$2,true,'active')",[id,role]);
 };
 for(const name of fs.readdirSync('src/db/migrations').filter(n=>n.endsWith('.sql')).sort()){
   if(name.startsWith('0081')) await member(ids.paid);
   const sql=fs.readFileSync('src/db/migrations/'+name,'utf8');
   if(name.startsWith('0050')){const i=sql.indexOf('begin;');await db.exec(sql.slice(0,i));await db.exec(sql.slice(i));}
   else await db.exec(sql);
 }
 await member(ids.free);await member(ids.company,'company');await member(ids.school,'training_provider');
 return db;
 }catch(e){await db.close();throw e;}
}
const ids=Object.fromEntries(['paid','free','company','school'].map((k,i)=>[k,'11000000-0000-4000-8000-00000000000'+(i+1)]));
async function actor(db,id){
 await db.exec('reset role');await db.query("select set_config('review.uid',$1,false)",[id??'']);
 if(id)await db.exec('set role authenticated');
}
async function run(){
 const db=await openDb();
 try{
 const query=async(q,a=[])=>(await db.query(q,a)).rows;
 const isFree=async id=>{await actor(db,id);return (await query('select is_freemium_v29() as free'))[0].free;};
 for(const [role,id] of Object.entries(ids))assert.equal(await isFree(id),role==='free');
 for(const id of [ids.company,ids.school]){
   await actor(db,id);
   await query('insert into connections(requester_profile_id,recipient_profile_id) values($1,$2)',[id,ids.free]);
 }
 await actor(db,ids.free);
 const pending=async()=>(await query("select id,requester_profile_id from connections where recipient_profile_id=$1 and status='pending'",[ids.free]));
 const invitations=await pending();assert.equal(invitations.length,2);
 const denied=fn=>assert.rejects(fn,e=>e.code==='42501');
 await denied(()=>query("update connections set status='accepted' where id=$1",[invitations[0].id]));
 assert.equal((await pending()).length,2);
 await query("update connections set status='rejected',responded_at=now() where id=$1",[invitations[0].id]);
 assert.equal((await pending()).length,1);
 await denied(()=>query('insert into connections(requester_profile_id,recipient_profile_id) values($1,$2)',[ids.free,ids.paid]));
 await denied(()=>query("update professional_plans set plan='professional' where profile_id=$1",[ids.free]));
 await denied(()=>query("insert into posts(author_profile_id,body) values($1,'Test')",[ids.free]));
 await actor(db,ids.paid);await query("insert into posts(author_profile_id,body) values($1,'Test')",[ids.paid]);
 await actor(db,ids.free);assert.equal((await query("select body from posts where body='Test'")).length,1);
 // Free members can receive real activity and mark notifications read.
 await actor(db,null);
 await query("insert into connections(requester_profile_id,recipient_profile_id,status) values($1,$2,'accepted')",[ids.paid,ids.free]);
 await query("insert into notifications(recipient_profile_id,actor_profile_id,type,title) values($1,$2,'connection_request','QA invitation')",[ids.free,ids.paid]);
 await actor(db,ids.paid);
 const sent=(await query("select * from send_direct_message($1,'QA private message')",[ids.free]))[0];
 assert.equal((await query('select id from messages where id=$1',[sent.message_id])).length,1);
 await actor(db,ids.free);
 assert.equal((await query('select id from messages where id=$1',[sent.message_id])).length,0);
 assert.equal((await query('select id from message_conversations where id=$1',[sent.conversation_id])).length,0);
 await denied(()=>query("select * from send_direct_message($1,'QA reply')",[ids.paid]));
 await denied(()=>query("update profiles set profile_type='company' where id=$1",[ids.free]));
 const before=await query("select id,read_at from notifications where title='QA invitation'");
 assert.equal(before.length,1);assert.equal(before[0].read_at,null);
 const marked=await query('update notifications set read_at=now() where id=$1 returning read_at',[before[0].id]);assert.ok(marked[0].read_at);
 const post=(await query("select id from posts where body='Test'"))[0].id;
 await denied(()=>query("insert into comments(post_id,author_profile_id,body) values($1,$2,'QA')",[post,ids.free]));
 await denied(()=>query("insert into likes(post_id,profile_id) values($1,$2)",[post,ids.free]));
 await denied(()=>query("select create_feed_repost($1,'QA')",[post]));
 console.log('PASS real direct messages readable by paid sender, unavailable to Freemium; notifications read and marked, comments, reactions and sharing locked.');
 console.log('PASS existing Professional, new Freemium, Company and School; read feed, post restriction, plan ownership, incoming invitations, accept gate, ignore and send restriction.');
 }finally{await db.close();}
}
module.exports={openDb,actor,ids};
if(require.main===module)run().catch(e=>{console.error(e.message,e.code,e.query?.slice(0,200));process.exitCode=1;});
