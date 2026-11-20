-- Feed video. Apply before enabling WELDOO_FEED_VIDEO_V23_ENABLED.
begin;
alter table public.posts add column video_path text;
alter table public.posts add constraint posts_one_media_kind check (video_path is null or (image_url is null and cardinality(image_urls)=0));
create index posts_video_path_idx on public.posts(video_path) where video_path is not null;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('post-videos','post-videos',false,10485760,array['video/mp4','video/quicktime','video/webm','video/x-msvideo','video/ogg','video/mpeg'])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create function public.check_post_video_v23() returns trigger language plpgsql security definer set search_path='' as $$
declare media storage.objects%rowtype;
begin
 if new.video_path is null then return new; end if;
 if new.video_path !~ '^[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}\.(mp4|mov|webm|avi|ogv|mpeg)$' or split_part(new.video_path,'/',1)<>new.author_profile_id::text then raise exception 'Invalid post video owner or path'; end if;
 select * into media from storage.objects where bucket_id='post-videos' and name=new.video_path;
 if not found or coalesce((media.metadata->>'size')::bigint,0) not between 1 and 10485760 or not coalesce(media.metadata->>'mimetype','')=any(array['video/mp4','video/quicktime','video/webm','video/x-msvideo','video/ogg','video/mpeg']) then raise exception 'Invalid post video'; end if;
 return new;
end $$;
revoke all on function public.check_post_video_v23() from public;
create trigger posts_check_video_v23 before insert or update of video_path,author_profile_id,image_url,image_urls on public.posts for each row execute function public.check_post_video_v23();
create policy post_videos_read on storage.objects for select to anon,authenticated using(bucket_id='post-videos' and ((storage.foldername(name))[1]=auth.uid()::text or exists(select 1 from public.posts p where p.video_path=name and p.status='published')));
create policy post_videos_upload on storage.objects for insert to authenticated with check(bucket_id='post-videos' and (storage.foldername(name))[1]=auth.uid()::text and exists(select 1 from public.profiles p where p.id=auth.uid() and p.status='active' and p.onboarding_completed));
-- Uploaded objects are immutable. Only unused objects may be removed by their owner.
create policy post_videos_delete on storage.objects for delete to authenticated using(bucket_id='post-videos' and (storage.foldername(name))[1]=auth.uid()::text and not exists(select 1 from public.posts p where p.video_path=name));
commit;
