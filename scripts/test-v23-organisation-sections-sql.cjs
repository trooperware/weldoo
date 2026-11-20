/* eslint-disable @typescript-eslint/no-require-imports -- Isolated PostgreSQL fixture; no remote writes. */
const fs=require('node:fs'),assert=require('node:assert/strict');
const base=process.env.PGLITE_PACKAGE_PATH ?? require('node:path').dirname(require('node:path').dirname(require.resolve('@electric-sql/pglite')));
const {PGlite}=require(base),{pg_trgm}=require(base+'/dist/contrib/pg_trgm.cjs'),{pgcrypto}=require(base+'/dist/contrib/pgcrypto.cjs');
const db=new PGlite({extensions:{pg_trgm,pgcrypto}}),root=process.cwd();
const company='11000000-0000-4000-8000-000000000001',school='11000000-0000-4000-8000-000000000002',professional='11000000-0000-4000-8000-000000000003',inactive='11000000-0000-4000-8000-000000000004';
async function uid(role,id){await db.exec('reset role');await db.query("select set_config('review.uid',$1,false)",[id??'']);await db.exec('set role '+role);}
async function rejected(fn){let failed=false;try{await fn();}catch{failed=true;}assert.ok(failed,'Expected rejection');}
(async()=>{
 await db.exec("create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('review.uid',true),'')::uuid$$;grant usage on schema auth to anon,authenticated;grant execute on function auth.uid() to anon,authenticated;");
 for(const n of ['0001_initial_schema.sql','0002_row_level_security.sql','0018_organisation_status_business_types.sql','0068_organisation_sections_v23.sql'])await db.exec(fs.readFileSync(root+'/src/db/migrations/'+n,'utf8'));
 await db.query('insert into auth.users values($1),($2),($3),($4)',[company,school,professional,inactive]);
 await db.query("insert into profiles(id,profile_type,status,display_name,onboarding_completed)values($1,'company','active','Company',true),($2,'training_provider','active','School',true),($3,'professional','active','Professional',true),($4,'company','deactivated','Inactive',true)",[company,school,professional,inactive]);
 await db.query("insert into companies(owner_profile_id,name,sector,company_size,contact_email,logo_url,cover_url)values($1,'Company','Old sector','11–50','keep@example.org','logo','cover'),($2,'Inactive',null,null,null,null,null)",[company,inactive]);
 await db.query("insert into training_providers(owner_profile_id,name,training_types,contact_email)values($1,'School',array['Original course'],'school@example.org')",[school]);
 const fields={name:'Updated organisation',sector:'Education & Training',location:'Barcelona',website:'https://example.org',description:'Updated description'},header={...fields,businessTypes:['service_provider']};
 const patch=(s,p)=>db.query('select save_organisation_section_v23($1,$2::jsonb)',[s,JSON.stringify(p)]);
 await uid('anon');await rejected(()=>patch('header',header));
 for(const id of [professional,inactive]){await uid('authenticated',id);await rejected(()=>patch('header',header));}
 for(const [id,table] of [[company,'companies'],[school,'training_providers']]){
  await uid('authenticated',id);
  await patch('header',header);
  let row=(await db.query('select * from '+table+' where owner_profile_id=$1',[id])).rows[0];
  const profile=(await db.query('select * from profiles where id=$1',[id])).rows[0];assert.equal(profile.headline,fields.sector);assert.equal(profile.bio,fields.description);assert.equal(profile.location,fields.location);assert.equal(profile.website_url,fields.website);
  assert.equal(row.sector,fields.sector);assert.equal(row.name,fields.name);assert.deepEqual(row.business_types,['service_provider']);
  await patch('about',{...fields,name:'About organisation',sector:'',location:'',website:'',description:''});
  row=(await db.query('select * from '+table+' where owner_profile_id=$1',[id])).rows[0];
  assert.equal((await db.query('select display_name from profiles where id=$1',[id])).rows[0].display_name,'About organisation');
  assert.equal(row.name,'About organisation');assert.equal(row.sector,null);assert.equal(row.description,null);assert.equal(row.location,null);assert.equal(row.website_url,null);assert.deepEqual(row.business_types,['service_provider']);
  assert.equal(row.current_status,'none');assert.equal(row.contact_email,id===company?'keep@example.org':'school@example.org');
  if(id===company){assert.equal(row.company_size,'11–50');assert.equal(row.logo_url,'logo');assert.equal(row.cover_url,'cover');}else assert.deepEqual(row.training_types,['Original course']);
  for(const bad of [{...header,businessTypes:['service_provider','service_provider']},{...header,businessTypes:['invalid']},{...header,name:'x'},{...header,sector:'x'.repeat(161)},{...header,website:'javascript:alert(1)'},{...header,website:'https://user:pass@example.org'},{...header,description:'x'.repeat(4001)},{...header,owner_profile_id:company},{...header,location:null}])await rejected(()=>patch('header',bad));
  await rejected(()=>patch('about',header));await rejected(()=>patch('unknown',fields));
  assert.equal((await db.query('select name from '+table+' where owner_profile_id=$1',[id])).rows[0].name,'About organisation');
  await patch('header',{...fields,businessTypes:[]});assert.deepEqual((await db.query('select business_types from '+table+' where owner_profile_id=$1',[id])).rows[0].business_types,[]);
 }
 await uid('authenticated',company);
 await patch('header',{...header,name:'Company isolated'});
 await uid('authenticated',school);
 assert.equal((await db.query('select name from training_providers where owner_profile_id=$1',[school])).rows[0].name,fields.name);
 await db.query("insert into training_providers(owner_profile_id,name)values($1,'Duplicate school')",[school]);await rejected(()=>patch('header',header));
 console.log('PASS company/school persistence, owner/active guards, strict SQL validation, scoped About save, clearing, unrelated-field retention, identity sync, duplicate rejection and isolation');await db.close();
})().catch(e=>{console.error(e);process.exitCode=1;});
