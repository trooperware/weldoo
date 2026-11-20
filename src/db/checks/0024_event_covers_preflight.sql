-- Read-only checks. Run on the intended target before enabling event covers.
select 'cover_column' as check_name, exists(select 1 from information_schema.columns where table_schema='public' and table_name='course_events' and column_name='cover_path') as passed
union all select 'private_bucket', exists(select 1 from storage.buckets where id='event-covers' and public=false and file_size_limit=3145728 and allowed_mime_types=array['image/webp'])
union all select 'cover_index', to_regclass('public.course_events_cover_path_idx') is not null
union all select 'cover_constraint', exists(select 1 from pg_constraint where conrelid='public.course_events'::regclass and conname='course_events_cover_path_check')
union all select 'asset_trigger', exists(select 1 from pg_trigger where tgrelid='public.course_events'::regclass and tgname='course_events_check_cover' and tgenabled='O')
union all select 'cover_policies', (select count(*)=3 from pg_policies where schemaname='storage' and tablename='objects' and policyname in ('event_covers_insert_centre','event_covers_read','event_covers_delete_unlinked'))
union all select 'centre_access', to_regprocedure('public.can_manage_academy(uuid)') is not null;
