/* eslint-disable @typescript-eslint/no-require-imports -- Temporary PostgreSQL adapter used only by the local profile-tab checks. */
const fs = require('node:fs'), path = require('node:path');
const pgPath = process.env.PGLITE_PACKAGE_PATH ?? path.dirname(path.dirname(require.resolve('@electric-sql/pglite')));
const { PGlite } = require(pgPath), { pgcrypto } = require(pgPath + '/dist/contrib/pgcrypto.cjs'), { pg_trgm } = require(pgPath + '/dist/contrib/pg_trgm.cjs');
const ids = {
 professional: '11000000-0000-4000-8000-000000000001', company: '11000000-0000-4000-8000-000000000002', training_provider: '11000000-0000-4000-8000-000000000003',
 connected: '11000000-0000-4000-8000-000000000004', pending: '11000000-0000-4000-8000-000000000005', rejected: '11000000-0000-4000-8000-000000000006', other: '11000000-0000-4000-8000-000000000007', inactive: '11000000-0000-4000-8000-000000000008',
 companyEntity: '22000000-0000-4000-8000-000000000002', providerEntity: '22000000-0000-4000-8000-000000000003', job: '33000000-0000-4000-8000-000000000001', draftJob: '33000000-0000-4000-8000-000000000002', course: '44000000-0000-4000-8000-000000000001', event: '44000000-0000-4000-8000-000000000002', draftCourse: '44000000-0000-4000-8000-000000000003', draftEvent: '44000000-0000-4000-8000-000000000004',
};
async function createReviewDb() {
 const db = new PGlite({ extensions: { pgcrypto, pg_trgm } });
 await db.exec("create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('review.uid',true),'')::uuid$$;grant usage on schema auth to anon,authenticated;");
 for (const file of ['0001_initial_schema.sql', '0002_row_level_security.sql', '0005_fix_connections_rls.sql', '0006_feed_comment_summaries.sql', '0007_feed_recent_comment_preview.sql', '0008_feed_multiple_post_images.sql', '0017_professional_roles_skills.sql', '0018_organisation_status_business_types.sql']) await db.exec(fs.readFileSync(process.cwd() + '/src/db/migrations/' + file, 'utf8'));
 for (const key of ['professional','company','training_provider','connected','pending','rejected','other','inactive']) {
  await db.query('insert into auth.users values($1)', [ids[key]]);
  await db.query('insert into public.profiles(id,profile_type,status,display_name,headline,bio,location,onboarding_completed) values($1,$2,$3,$4,$5,$6,$7,true)', [ids[key], ['company','training_provider'].includes(key) ? key : 'professional', key === 'inactive' ? 'deactivated' : 'active', 'Local '+key.replace('_',' '), 'Welding community', 'Local About.\nIsolated profile review.', 'Barcelona, Spain']);
 }
 await db.query("insert into public.professional_profiles(profile_id,welding_processes,availability)values($1,array['TIG'],'open_to_opportunities')", [ids.professional]);
 await db.query("insert into public.companies(id,owner_profile_id,name,sector,company_size,location,description,current_status,business_types)values($1,$2,'Local welding company','Welding & Fabrication','11–50 employees','Barcelona, Spain','Existing company About.','hiring',array['service_provider'])", [ids.companyEntity,ids.company]);
 await db.query("insert into public.training_providers(id,owner_profile_id,name,location,description,training_types,business_types)values($1,$2,'Local welding centre','Girona, Spain','Existing centre About.',array['TIG training'],array['service_provider'])", [ids.providerEntity,ids.training_provider]);
 for (const owner of [ids.professional,ids.company,ids.training_provider]) {
  for (const [target,status] of [[ids.connected,'accepted'],[ids.pending,'pending'],[ids.rejected,'rejected'],[ids.inactive,'accepted']]) await db.query('insert into public.connections(requester_profile_id,recipient_profile_id,status)values($1,$2,$3)', [owner,target,status]);
 }
 await db.query("insert into public.connections(requester_profile_id,recipient_profile_id,status)values($1,$2,'accepted'),($3,$4,'accepted')", [ids.company,ids.professional,ids.training_provider,ids.professional]);
 for (const [id,title,status] of [[ids.job,'Published welding job','published'],[ids.draftJob,'Private draft welding job','draft']]) await db.query("insert into public.jobs(id,company_id,created_by_profile_id,title,description,location,status)values($1,$2,$3,$4,'Temporary job description for local validation.','Barcelona, Spain',$5)", [id,ids.companyEntity,ids.company,title,status]);
 await db.query("insert into public.job_applications(job_id,applicant_profile_id,status)values($1,$2,'viewed'),($1,$3,'submitted')", [ids.job,ids.professional,ids.other]);
 for (const [id,type,status,title] of [[ids.course,'online_course','published','Published TIG course'],[ids.event,'sector_event','published','Published welding event'],[ids.draftCourse,'workshop','draft','Private draft workshop'],[ids.draftEvent,'sector_event','draft','Private draft event']]) await db.query("insert into public.course_events(id,training_provider_id,created_by_profile_id,type,title,description,location,status,starts_at)values($1,$2,$3,$4,$5,'Temporary training description for local validation.','Girona, Spain',$6,'2026-11-15T10:00:00Z')", [id,ids.providerEntity,ids.training_provider,type,title,status]);
 for (const owner of [ids.professional,ids.company,ids.training_provider,ids.other]) {
  await db.query("insert into public.saved_items(profile_id,item_type,job_id)values($1,'job',$2)", [owner,ids.job]);
  for (const id of [ids.course,ids.event]) {
   await db.query("insert into public.saved_items(profile_id,item_type,course_event_id)values($1,'course_event',$2)", [owner,id]);
   await db.query('insert into public.course_event_interests(profile_id,course_event_id)values($1,$2)', [owner,id]);
  }
 }
 // Filters/order/range in the real query functions are evaluated by PostgreSQL RLS.
 // JSON relationship embedding is an adapter for these checks, not a PostgREST server.
 let tail = Promise.resolve();
 function run(id, descriptor) { const result = tail.then(async()=> {
  await db.exec('reset role'); await db.query("select set_config('review.uid',$1,false)",[id??'']); await db.exec('set role '+(id?'authenticated':'anon'));
  const table=descriptor.table; if(!['profiles','professional_profiles','companies','training_providers','connections','job_applications','saved_items','jobs','course_event_interests','course_enrollments','course_events','posts','likes','comments','post_reposts','post_event_shares'].includes(table)) throw Error('Unsupported review table');
  const values=[],conditions=[],joins=[]; let projection='t.*';
  if(descriptor.select.includes('posts!inner(')){joins.push('inner join public.posts fp on fp.id=t.post_id');projection+=',to_jsonb(fp) as posts';}
  if((descriptor.select.includes('jobs(')||descriptor.select.includes('jobs!inner('))) { joins.push('left join public.jobs j on j.id=t.job_id','left join public.companies c on c.id=j.company_id');projection += ",case when j.id is null then null else to_jsonb(j)||jsonb_build_object('companies',case when c.id is null then null else to_jsonb(c) end) end as jobs"; }
  if(descriptor.select.includes('course_events')) { joins.push((descriptor.select.includes('course_events!inner')?'inner':'left')+' join public.course_events e on e.id=t.'+(table==='course_enrollments'?'course_id':'course_event_id'),'left join public.training_providers p on p.id=e.training_provider_id');projection += ",case when e.id is null then null else to_jsonb(e)||jsonb_build_object('training_providers',case when p.id is null then null else to_jsonb(p) end) end as course_events"; }
  if(table==='job_applications'&&descriptor.select.includes('profiles(')){joins.push('left join public.profiles ap on ap.id=t.applicant_profile_id');projection+=",case when ap.id is null then null else jsonb_build_object('id',ap.id,'display_name',ap.display_name,'headline',ap.headline,'location',ap.location) end as profiles";}
  if(table==='jobs'&&descriptor.select.includes('companies(')){joins.push('left join public.companies c on c.id=t.company_id');projection+=",case when c.id is null then null else to_jsonb(c) end as companies";}
  if(table==='course_event_interests'&&descriptor.select.includes('profiles(')){joins.push('left join public.profiles ip on ip.id=t.profile_id');projection+=",case when ip.id is null then null else jsonb_build_object('id',ip.id,'display_name',ip.display_name,'headline',ip.headline,'location',ip.location,'profile_type',ip.profile_type) end as profiles";}
  if(table==='course_events'&&descriptor.select.includes('training_providers(')){joins.push('left join public.training_providers p on p.id=t.training_provider_id');projection+=",case when p.id is null then null else to_jsonb(p) end as training_providers";}
  const field=(key)=>{if(!/^((course_events|posts|jobs)\.)?[a-z_]+$/.test(key))throw Error('Unsupported field');return key.startsWith('jobs.')?'j.'+key.slice(5):key.startsWith('posts.')?'fp.'+key.slice(6):key.startsWith('course_events.')?'e.'+key.slice(14):'t.'+key;};
  const param=(value)=>{values.push(value);return '$'+values.length;};
  for(const[op,key,value]of descriptor.filters){if(op==='eq'||op==='neq'||op==='gt')conditions.push(field(key)+(op==='eq'?'=':op==='gt'?'>':'<>')+param(value));else if(op==='notNull')conditions.push(field(key)+' is not null');else if(op==='in')conditions.push(field(key)+' in ('+value.map(param).join(',')+')');else if(op==='ilike')conditions.push(field(key)+' ilike '+param(value));else if(op==='contains')conditions.push(field(key)+' @> '+param(value));else if(op==='overlaps')conditions.push(field(key)+' && '+param(value));else throw Error('Unsupported filter');}
  function splitFilter(value){let depth=0,start=0;const parts=[];for(let i=0;i<value.length;i++){if(value[i]==='(')depth++;if(value[i]===')')depth--;if(value[i]===','&&depth===0){parts.push(value.slice(start,i));start=i+1;}}parts.push(value.slice(start));return parts;}
  function filterSql(value){
   const date=value.match(/^(starts_at|ends_at)\.(is\.null|gt\.(.+))$/);
   if(date)return date[2]==='is.null'?field(date[1])+' is null':field(date[1])+'>'+param(date[3]);
   if(value.startsWith('and(')&&value.endsWith(')'))return '('+splitFilter(value.slice(4,-1)).map(filterSql).join(' and ')+')';const like=value.match(/^(title|description|location|duration_text|price_text)\.ilike\.(.*)$/);if(like)return field(like[1])+' ilike '+param(like[2]);const m=value.match(/^(requester_profile_id|recipient_profile_id)\.(eq|in)\.([0-9a-f-]{36}|\([0-9a-f,-]+\))$/);if(!m)throw Error('Unsupported or filter');return m[2]==='eq'?field(m[1])+'='+param(m[3]):field(m[1])+' in ('+m[3].slice(1,-1).split(',').map(param).join(',')+')';}
  for(const filter of descriptor.or??[])conditions.push('('+splitFilter(filter).map(filterSql).join(' or ')+')');
  let sql='select '+projection+' from public.'+table+' t '+joins.join(' ')+(conditions.length?' where '+conditions.join(' and '):'');
  if(descriptor.mutation){
   const m=descriptor.mutation;
   if(m.insert){const rows=Array.isArray(m.insert)?m.insert:[m.insert],keys=Object.keys(rows[0]);if(keys.some(k=>!/^[a-z_]+$/.test(k)))throw Error('Invalid mutation field');sql='insert into public.'+table+'('+keys.join(',')+') values '+rows.map(r=>'('+keys.map(k=>param(r[k])).join(',')+')').join(',');if(m.conflict){const keys=m.conflict.split(',');if(keys.some(k=>!/^[a-z_]+$/.test(k)))throw Error('Invalid conflict field');sql+=' on conflict('+keys.join(',')+') do nothing'}sql+=' returning *';}
   else if(m.delete)sql='delete from public.'+table+' t'+(conditions.length?' where '+conditions.join(' and '):'')+' returning *';
   else if(m.update){const keys=Object.keys(m.update);if(keys.some(k=>!/^[a-z_]+$/.test(k)))throw Error('Invalid mutation field');sql='update public.'+table+' t set '+keys.map(k=>k+'='+param(m.update[k])).join(',')+(conditions.length?' where '+conditions.join(' and '):'')+' returning *';}
  }else{
  if(descriptor.orders.length)sql+=' order by '+descriptor.orders.map(([key,asc,nullsFirst])=>field(key)+(asc?' asc':' desc')+(nullsFirst===undefined?'':nullsFirst?' nulls first':' nulls last')).join(',');
  if(descriptor.range){sql+=' limit '+param(descriptor.range[1]-descriptor.range[0]+1)+' offset '+param(descriptor.range[0]);}
  }
  const rows=(await db.query(sql,values)).rows;
  const count=descriptor.count?(await db.query('select count(*)::integer as count from public.'+table+' t '+joins.join(' ')+(conditions.length?' where '+conditions.join(' and '):''),values.slice(0,descriptor.range?values.length-2:values.length))).rows[0].count:undefined;
  if(descriptor.count&&descriptor.range?.[0]>0&&descriptor.range[0]>=count)return {data:null,error:{code:'PGRST103',message:'Requested range not satisfiable'},count:null};
  if(descriptor.single&&rows.length>1) return {data:null,error:{message:'Multiple rows'}};
  return {data:descriptor.single?(rows[0]??null):rows,error:null,...(descriptor.count?{count}:{})};
 }); tail=result.catch(()=>{}); return result; }
 function as(id,sql,values=[]){const result=tail.then(async()=>{await db.exec('reset role');await db.query("select set_config('review.uid',$1,false)",[id??'']);await db.exec('set role '+(id?'authenticated':'anon'));return db.query(sql,values)});tail=result.catch(()=>{});return result;}
 function rpc(id,name,args){const sql=name==='feed_comment_preview'?'select * from public.feed_comment_preview($1::uuid[],$2::integer)':name==='feed_comment_counts'?'select * from public.feed_comment_counts($1::uuid[])':null;if(!sql)return Promise.resolve({data:null,error:{code:'PGRST202',message:'Review RPC unavailable'}});return as(id,sql,name==='feed_comment_preview'?[args.target_post_ids,args.preview_limit]:[args.target_post_ids]).then(r=>({data:r.rows,error:null})).catch(e=>({data:null,error:{message:e.message,code:e.code}}));}
 function client(id,{log=[],failTable}={}) {return {auth:{getUser:async()=>({data:{user:id?{id}:null},error:null})},rpc(name,args){return rpc(id,name,args)},from(table){const d={table,select:'',filters:[],or:[],orders:[],range:null,single:false}; const q={select(columns,options){d.select=columns;d.count=options?.count==='exact';return q;},eq(k,v){d.filters.push(['eq',k,v]);return q;},neq(k,v){d.filters.push(['neq',k,v]);return q;},gt(k,v){d.filters.push(['gt',k,v]);return q;},not(k,op,v){if(op!=='is'||v!==null)throw Error('Unsupported not filter');d.filters.push(['notNull',k,v]);return q;},in(k,v){d.filters.push(['in',k,v]);return q;},ilike(k,v){d.filters.push(['ilike',k,v]);return q;},contains(k,v){d.filters.push(['contains',k,v]);return q;},overlaps(k,v){d.filters.push(['overlaps',k,v]);return q;},or(f){d.or.push(f);return q;},order(k,o){d.orders.push([k,o.ascending,o.nullsFirst]);return q;},range(a,b){d.range=[a,b];return q;},limit(count){d.range=[0,count-1];return q;},maybeSingle(){d.single=true;return q;},single(){d.single=true;return q;},insert(rows){d.mutation={insert:rows};return q;},upsert(rows,opts){d.mutation={insert:rows,conflict:opts?.onConflict};return q;},delete(){d.mutation={delete:true};return q;},update(row){d.mutation={update:row};return q;},then(resolve,reject){log.push(JSON.parse(JSON.stringify(d)));return (table===failTable?Promise.resolve({data:null,error:{message:'Isolated read failure'}}):run(id,d)).then(resolve,reject);}};return q;}};}
 return {db,run,as,client,ids,idle:()=>tail};
}
module.exports={createReviewDb,ids};
