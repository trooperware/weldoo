/* eslint-disable @typescript-eslint/no-require-imports -- Disposable PostgreSQL database with Supabase's default grants. */
// Nothing in the public schema may be readable or callable with the public API key alone.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {PGlite}=require('@electric-sql/pglite'),{pg_trgm}=require('@electric-sql/pglite/contrib/pg_trgm'),{pgcrypto}=require('@electric-sql/pglite/contrib/pgcrypto');
const check=fs.readFileSync('src/db/checks/0083_require_session_check.sql','utf8');
const migrations=fs.readdirSync('src/db/migrations').filter(f=>f.endsWith('.sql')).sort();
const privacy=migrations.find(f=>f.startsWith('0083'));

async function open(files){
 const db=new PGlite({extensions:{pg_trgm,pgcrypto}});
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
 create publication supabase_realtime;create schema auth;create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('review.uid',true),'')::uuid$$;
 create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,owner uuid,owner_id text,metadata jsonb,unique(bucket_id,name));
 alter table storage.objects enable row level security;
 create function storage.foldername(text) returns text[] language sql immutable as $$select string_to_array($1,'/')$$;
 grant usage on schema auth,storage,public to anon,authenticated,service_role;
 grant select,insert,update,delete on storage.objects to anon,authenticated;
 alter default privileges in schema public grant all on tables to anon,authenticated,service_role;
 alter default privileges in schema public grant all on sequences to anon,authenticated,service_role;
 alter default privileges in schema public grant execute on functions to anon,authenticated,service_role;`);
 for(const name of files)await db.exec(fs.readFileSync('src/db/migrations/'+name,'utf8'));
 return db;
}
const members=async db=>(await db.query(`select p.oid::regprocedure::text as name,r.role,has_function_privilege(r.role,p.oid,'execute')::text as access
 from pg_proc p cross join (values('authenticated'),('service_role')) r(role) where p.pronamespace='public'::regnamespace and p.prokind='f'
 union all select c.oid::regclass::text,r.role,concat_ws(',',has_table_privilege(r.role,c.oid,'select'),has_table_privilege(r.role,c.oid,'insert'),has_table_privilege(r.role,c.oid,'update'),has_table_privilege(r.role,c.oid,'delete'))
 from pg_class c cross join (values('authenticated'),('service_role')) r(role) where c.relnamespace='public'::regnamespace and c.relkind in('r','p','v','m') order by 1,2`)).rows;
const as=async(db,role,uid,sql)=>{
 await db.exec(`select set_config('review.uid','${uid??''}',false);set role ${role};`);
 try{return (await db.query(sql)).rows}finally{await db.exec('reset role')}
};
const denied=(db,sql)=>assert.rejects(as(db,'anon',null,sql),e=>e.code==='42501',sql);

async function verify(label,files){
 const db=await open(files.filter(f=>f!==privacy));
 try{
  assert.ok((await db.query(check)).rows.length,`${label}: the check detects open access before the migration`);
  const before=await members(db),sql=fs.readFileSync('src/db/migrations/'+privacy,'utf8');
  for(let run=0;run<2;run++)await db.exec(sql);
  assert.deepEqual((await db.query(check)).rows,[],`${label}: signed-out visitors have no access`);
  assert.deepEqual(await members(db),before,`${label}: members and the service role keep their access`);

  const id='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002';
  for(const user of [id,other]){
   await db.query('insert into auth.users(id) values($1)',[user]);
   await db.query("insert into public.profiles(id,display_name,profile_type,onboarding_completed,status) values($1,'Test member','professional',true,'active')",[user]);
  }
  await db.query("insert into public.posts(author_profile_id,body,status) values($1,'Members only','published')",[other]);
  await db.query("insert into storage.objects(bucket_id,name) values('avatars',$1)",[other+'/photo.webp']);
  for(const table of ['profiles','professional_profiles','companies','training_providers','posts','comments','jobs','course_events'])await denied(db,`select * from public.${table}`);
  await denied(db,"select public.jobs_discovery_salary_page('{}'::jsonb,1)");
  await denied(db,`insert into public.posts(author_profile_id,body) values('${id}','x')`);
  assert.equal((await as(db,'anon',null,'select * from storage.objects')).length,0,`${label}: visitors cannot list files`);
  assert.equal((await as(db,'authenticated',id,'select * from public.posts')).length,1,`${label}: members read posts`);
  assert.equal((await as(db,'authenticated',id,`select * from public.profiles where id='${other}'`)).length,1,`${label}: members read profiles`);
  assert.equal((await as(db,'authenticated',id,"select * from storage.objects where bucket_id='avatars'")).length,1,`${label}: members list public images`);
  await as(db,'authenticated',id,"select public.jobs_discovery_salary_page('{}'::jsonb,1)");
 }finally{await db.close()}
}
(async()=>{
 await verify('all migrations',migrations);
 // Production has not applied 0081 yet.
 await verify('without 0081',migrations.filter(f=>!f.startsWith('0081')));
 console.log('PASS signed-out visitors cannot read member data');
})().catch(error=>{console.error(error);process.exitCode=1});
