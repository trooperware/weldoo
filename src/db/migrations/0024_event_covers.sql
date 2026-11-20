-- Requires 0023. Private, immutable cover assets; no public bucket URLs for drafts.
alter table public.course_events add column cover_path text;
alter table public.course_events add constraint course_events_cover_path_check check (
  cover_path is null or (type='sector_event' and cover_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$')
);
create index course_events_cover_path_idx on public.course_events(cover_path) where cover_path is not null;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('event-covers','event-covers',false,3145728,array['image/webp']);

create policy event_covers_insert_centre on storage.objects for insert to authenticated with check (
  bucket_id='event-covers' and name ~ ('^'||auth.uid()::text||'/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$')
  and exists(select 1 from public.training_providers t where t.owner_profile_id=auth.uid() and public.can_manage_academy(t.id))
);
create policy event_covers_read on storage.objects for select to anon,authenticated using (
  bucket_id='event-covers' and (
    (split_part(name,'/',1)=auth.uid()::text and exists(select 1 from public.training_providers t join public.profiles p on p.id=t.owner_profile_id where p.id=auth.uid() and p.profile_type='training_provider' and p.status='active' and p.onboarding_completed))
    or exists(select 1 from public.course_events e where e.cover_path=name and e.type='sector_event' and e.status='published')
  )
);
-- No UPDATE policy: replacing a cover always creates a new path.
create policy event_covers_delete_unlinked on storage.objects for delete to authenticated using (
  bucket_id='event-covers' and split_part(name,'/',1)=auth.uid()::text
  and exists(select 1 from public.training_providers t where t.owner_profile_id=auth.uid() and public.can_manage_academy(t.id))
  and not exists(select 1 from public.course_events e where e.cover_path=name)
);

create function public.check_event_cover_asset() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if new.cover_path is not null and (tg_op='INSERT' or new.cover_path is distinct from old.cover_path) then
    if split_part(new.cover_path,'/',1) <> new.created_by_profile_id::text
       or not exists(select 1 from storage.objects o where o.bucket_id='event-covers' and o.name=new.cover_path) then
      raise exception 'Cover must be an existing asset uploaded by the event creator' using errcode='23514';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.check_event_cover_asset() from public;
create trigger course_events_check_cover before insert or update of cover_path on public.course_events for each row execute function public.check_event_cover_asset();
