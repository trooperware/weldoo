-- Read-only. Run after 0071, before enabling video on a target deployment.
select 'video column' as check_name, exists(select 1 from information_schema.columns where table_schema='public' and table_name='posts' and column_name='video_path') as passed
union all select 'private 10 MB bucket',exists(select 1 from storage.buckets where id='post-videos' and not public and file_size_limit=10485760)
union all select 'three storage policies',3=(select count(*) from pg_policies where schemaname='storage' and tablename='objects' and policyname in ('post_videos_read','post_videos_upload','post_videos_delete'))
union all select 'validation trigger',exists(select 1 from pg_trigger where tgrelid='public.posts'::regclass and tgname='posts_check_video_v23' and not tgisinternal)
union all select 'one media kind constraint',exists(select 1 from pg_constraint where conrelid='public.posts'::regclass and conname='posts_one_media_kind');
