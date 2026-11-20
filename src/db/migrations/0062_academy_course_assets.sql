begin;
alter table public.course_events drop constraint course_events_cover_path_check;
alter table public.course_events add constraint course_events_cover_path_check check(cover_path is null or cover_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$');
alter table public.course_events add column course_instructor text check(course_instructor is null or (length(btrim(course_instructor)) between 1 and 180 and type<>'sector_event'));
alter table public.course_events drop constraint course_events_course_language_check;
alter table public.course_events add constraint course_events_course_language_check check(course_language is null or course_language in ('en','es','fr','de','it','pt','nl','ar','zh','ja','other'));
create function public.can_create_courses() returns boolean language sql stable security definer set search_path=public,pg_temp as $$
 select exists(select 1 from public.profiles p where p.id=auth.uid() and p.status='active' and p.onboarding_completed and ((p.profile_type='company' and exists(select 1 from public.companies c where c.owner_profile_id=p.id)) or (p.profile_type='training_provider' and exists(select 1 from public.training_providers t where t.owner_profile_id=p.id))));
$$;
revoke all on function public.can_create_courses() from public;
grant execute on function public.can_create_courses() to anon,authenticated;
create policy academy_assets_insert on storage.objects for insert to authenticated with check(bucket_id in ('event-covers','event-speaker-photos') and public.can_create_courses() and name ~ ('^'||auth.uid()::text||'/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$'));
create policy academy_assets_owner_read on storage.objects for select to authenticated using(bucket_id in ('event-covers','event-speaker-photos') and split_part(name,'/',1)=auth.uid()::text and public.can_create_courses());
create policy academy_covers_published_read on storage.objects for select to anon,authenticated using(bucket_id='event-covers' and exists(select 1 from public.course_events c where c.type<>'sector_event' and c.status='published' and c.cover_path=name));
create policy academy_speakers_published_read on storage.objects for select to anon,authenticated using(bucket_id='event-speaker-photos' and exists(select 1 from public.course_events c where c.type<>'sector_event' and c.status='published' and c.speakers @> jsonb_build_array(jsonb_build_object('photoPath',name))));
commit;
