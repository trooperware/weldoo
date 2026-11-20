select 'private_speaker_bucket' as check_name, exists(select 1 from storage.buckets where id='event-speaker-photos' and public=false and file_size_limit=3145728 and allowed_mime_types=array['image/webp']) as passed
union all select 'speaker_photo_schema',public.valid_event_program('[{"name":"Name","role":"","photoPath":"11000000-0000-4000-8000-000000000001/22000000-0000-4000-8000-000000000001.webp"}]'::jsonb,'speakers')
union all select 'speaker_asset_trigger',exists(select 1 from pg_trigger where tgrelid='public.course_events'::regclass and tgname='course_events_check_speaker_assets' and tgenabled='O')
union all select 'speaker_lookup_index',to_regclass('public.course_events_speaker_photos_idx') is not null;
