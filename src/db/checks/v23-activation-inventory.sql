-- Read-only inventory before/after v23 activation; run in the intended Supabase SQL Editor.
-- False is expected BEFORE a missing migration; never treat this inventory as migration history.
-- Do not reapply existing migrations. Verify helper semantics with the individual postchecks.
begin transaction read only;
with expected(migration, signature) as (values
('0036','public.create_feed_repost(uuid,text)'),
('0037','public.save_profile_photo_v23(text)'),
('0038','public.save_profile_cover_v23(text,double precision,double precision)'),
('0039','public.save_profile_status_v23(text)'),
('0040','public.save_profile_experience_v23(jsonb)'),
('0041','public.save_profile_education_v23(jsonb)'),
('0043','public.share_event_to_feed(uuid,uuid,text)'),
('0046','public.set_event_visibility(uuid,boolean)')
), objects as (select *,to_regprocedure(signature) as oid from expected)
select migration,signature,oid is not null as present,
 coalesce((select not prosecdef from pg_proc where pg_proc.oid=objects.oid),false) as security_invoker,
 case when oid is null then false else has_function_privilege('authenticated',oid,'execute') end as member_can_execute,
 case when oid is null then false else not has_function_privilege('anon',oid,'execute') end as guest_blocked
from objects order by migration;

with expected(migration, table_name, column_name) as (values
('0038','profiles','cover_position_x'),
('0038','profiles','cover_position_y'),
('0038','companies','cover_position_x'),
('0038','companies','cover_position_y'),
('0038','training_providers','cover_position_x'),
('0038','training_providers','cover_position_y'),
('0039','professional_profiles','current_status'),
('0040','professional_profiles','experience_entries'),
('0041','professional_profiles','education_entries'),
('0042','likes','reaction_emoji'),
('0046','course_events','hidden_previous_status')
)
select e.*,exists(select 1 from information_schema.columns c where c.table_schema='public' and c.table_name=e.table_name and c.column_name=e.column_name) as present
from expected e order by migration,table_name,column_name;

with expected(migration,table_name) as (values ('0036','post_reposts'),('0043','post_event_shares'))
select e.*,to_regclass('public.'||table_name) is not null as present,
 coalesce((select relrowsecurity from pg_class where oid=to_regclass('public.'||table_name)),false) as rls_enabled
from expected e;

-- Required existing objects. Presence alone does not certify policies or function versions.
select '0018 organisation status' as prerequisite,
 (select count(*)=2 from information_schema.columns where table_schema='public' and table_name in ('companies','training_providers') and column_name='current_status') as present
union all select '0023 academy permissions',to_regprocedure('public.can_manage_academy(uuid)') is not null
union all select '0026 program',to_regprocedure('public.valid_event_program(jsonb,text)') is not null
union all select '0026 program columns',(select count(*)=2 from information_schema.columns where table_schema='public' and table_name='course_events' and column_name in ('agenda_days','speakers'))
union all select 'Storage buckets',to_regclass('storage.buckets') is not null
union all select 'Storage objects',to_regclass('storage.objects') is not null;

-- Existing bases must keep RLS enabled.
select relname,relrowsecurity from pg_class where oid in
(to_regclass('public.profiles'),to_regclass('public.professional_profiles'),to_regclass('public.companies'),to_regclass('public.training_providers'),to_regclass('public.posts'),to_regclass('public.likes'),to_regclass('public.course_events'),to_regclass('storage.objects')) order by relname;

-- These counts must be zero for unambiguous photo/cover/status identity. No names or emails.
select 'company_owners_with_multiple_entities' as check_name,count(*) as conflicts from
(select owner_profile_id from public.companies group by owner_profile_id having count(*)>1) d
union all select 'school_owners_with_multiple_entities',count(*) from
(select owner_profile_id from public.training_providers group by owner_profile_id having count(*)>1) d;

-- 0045 additions; helpers 0044/0045 require their semantic postchecks after application.
select 'speaker_bucket' as check_name,exists(select 1 from storage.buckets where id='event-speaker-photos' and not public and file_size_limit=3145728 and allowed_mime_types=array['image/webp']) as passed
union all select 'speaker_trigger',exists(select 1 from pg_trigger where tgrelid=to_regclass('public.course_events') and tgname='course_events_check_speaker_assets' and tgenabled='O')
union all select 'speaker_index',to_regclass('public.course_events_speaker_photos_idx') is not null;
select policyname,cmd,roles from pg_policies where schemaname='storage' and tablename='objects' and policyname like 'event_speaker_photos_%' order by policyname;
commit;
