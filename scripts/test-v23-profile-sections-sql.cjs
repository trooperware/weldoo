/* eslint-disable @typescript-eslint/no-require-imports -- Standalone Node harness for a temporary PostgreSQL runtime. */
const fs=require('node:fs'),assert=require('node:assert/strict');
const base=process.env.PGLITE_PACKAGE_PATH ?? require('node:path').dirname(require('node:path').dirname(require.resolve('@electric-sql/pglite')));
const {PGlite}=require(base);const {pg_trgm}=require(base+'/dist/contrib/pg_trgm.cjs');const {pgcrypto}=require(base+'/dist/contrib/pgcrypto.cjs');
const db=new PGlite({extensions:{pg_trgm,pgcrypto}});const root=process.cwd();
const owner='11000000-0000-4000-8000-000000000001',other='11000000-0000-4000-8000-000000000002',company='11000000-0000-4000-8000-000000000003',inactive='11000000-0000-4000-8000-000000000004';
async function uid(role,id){await db.exec('reset role');await db.query("select set_config('review.uid',$1,false)",[id??'']);await db.exec('set role '+role);}
async function rejected(fn,code){try{await fn();assert.fail('Expected rejection');}catch(e){assert.equal(e.code,code);}}
(async()=>{
 await db.exec("create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('review.uid',true),'')::uuid$$;grant usage on schema auth to anon,authenticated;grant execute on function auth.uid() to anon,authenticated;");
 for(const n of ['0001_initial_schema.sql','0002_row_level_security.sql'])await db.exec(fs.readFileSync(root+'/src/db/migrations/'+n,'utf8'));
 await db.query('insert into auth.users values($1),($2),($3),($4)',[owner,other,company,inactive]);
 await db.query("insert into public.profiles(id,profile_type,status,display_name,onboarding_completed) values($1,'professional','active','Old owner',true),($2,'professional','active','Other owner',true),($3,'company','active','Company',true),($4,'professional','deactivated','Inactive',true)",[owner,other,company,inactive]);
 await db.query("insert into public.professional_profiles(profile_id,welding_processes,positions,certifications) values($1,array['Legacy process'],array['Senior Welding Engineer'],array['Legacy qualification'])",[owner]);
 await db.exec(fs.readFileSync(root+'/src/db/migrations/0017_professional_roles_skills.sql','utf8'));

 await db.exec(fs.readFileSync(root+'/src/db/migrations/0066_profile_sections_v23.sql','utf8'));
 const patch=(s,p)=>db.query('select save_profile_section_v23($1,$2::jsonb)',[s,JSON.stringify(p)]);
 await uid('anon',null);await rejected(()=>patch('roles',{roles:[]}),'42501');await uid('authenticated',company);await rejected(()=>patch('roles',{roles:[]}),'42501');await uid('authenticated',inactive);await rejected(()=>patch('roles',{roles:[]}),'42501');await uid('authenticated',owner);
 await rejected(()=>patch('skills',{entries:[]}),'P0001');
 const header={displayName:'New name',headline:'Engineer',company:'Manual company',location:'Barcelona',bio:'Bio'};
 await patch('header',header);await patch('roles',{roles:['welder','sales_person']});await patch('products',{products:['Cutting']});
 await patch('skills',{group:'material',entries:[{group:'material',value:'Carbon steel',skill:true,certification:false}]});await patch('skills',{group:'welder_type',entries:[{group:'welder_type',value:'TIG Welder (GTAW)',skill:true,certification:true}]});
 let row=(await db.query('select * from professional_profiles where profile_id=$1',[owner])).rows[0];assert.equal(row.company_name,'Manual company');assert.deepEqual(row.products,['Cutting']);assert.equal(row.skill_declarations.length,2);assert.deepEqual(row.positions,['Senior Welding Engineer']);assert.deepEqual(row.welding_processes,['Legacy process']);
 await patch('roles',{roles:[]});await patch('skills',{group:'material',entries:[]});row=(await db.query('select * from professional_profiles where profile_id=$1',[owner])).rows[0];assert.equal(row.skill_declarations.length,1);assert.deepEqual(row.materials,[]);assert.deepEqual(row.products,['Cutting']);
 await rejected(()=>patch('header',{...header,displayName:'Rollback',company:'x'.repeat(161)}),'23514');assert.equal((await db.query('select display_name from profiles where id=$1',[owner])).rows[0].display_name,'New name');assert.equal((await db.query('select display_name from profiles where id=$1',[other])).rows[0].display_name,'Other owner');
 await uid('authenticated',owner);await db.exec('reset role');
 await db.exec(fs.readFileSync(root+'/src/db/migrations/0078_professional_identity_matching.sql','utf8'));
 const entities=['21000000-0000-4000-8000-000000000001','21000000-0000-4000-8000-000000000002'];
 await db.query("insert into companies(id,owner_profile_id,name) values($1,$3,'Workshop'),($2,$3,'Workshop')",[...entities,company]);
 await uid('authenticated',owner);
 const save=(section,payload)=>db.query('select save_professional_identity_v28($1,$2::jsonb)',[section,JSON.stringify(payload)]);
 const identity={firstName:'Joana',lastName:'Puig Soler',headline:'Inspector',company:'Manual',organisationId:entities[1],location:'Girona',years:7,languages:['Catalan','English'],email:'j@example.test',phone:'123',postalCode:'08001',country:'Spain',birthday:'2000-02-29'};
 const read=async()=> (await db.query('select *,birthday::text as date_text from professional_identity where profile_id=$1',[owner])).rows[0];
 await save('identity',identity);assert.equal((await read()).company_id,entities[1]);assert.equal((await read()).date_text,'2000-02-29');
 await save('about',{bio:'Separate biography'});assert.deepEqual((await read()).languages,['Catalan','English']);
 await save('identity',{...identity,birthday:'',organisationId:null,languages:[]});assert.equal((await read()).birthday,null);assert.deepEqual((await read()).languages,[]);
 const publicRow=(await db.query('select p.display_name,p.bio,pp.company_name from profiles p join professional_profiles pp on pp.profile_id=p.id where p.id=$1',[owner])).rows[0];
 assert.deepEqual(publicRow,{display_name:'Joana Puig Soler',bio:'Separate biography',company_name:'Manual'});
 await uid('authenticated',other);assert.equal(await read(),undefined);
 await uid('authenticated',company);await assert.rejects(save('about',{bio:'x'}));
 console.log('PASS owner permissions, atomic rollback, section persistence, legacy and other-group retention, empty selections');await db.close();
})().catch(e=>{console.error(e);process.exitCode=1;});
