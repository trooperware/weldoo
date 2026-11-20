begin;
create table public.post_event_shares (
 post_id uuid primary key references public.posts(id) on delete cascade,
 event_id uuid references public.course_events(id) on delete set null
);
create index post_event_shares_event_idx on public.post_event_shares(event_id);
alter table public.post_event_shares enable row level security;
grant select on public.post_event_shares to anon, authenticated;
grant insert on public.post_event_shares to authenticated;
create policy post_event_shares_read on public.post_event_shares for select to anon, authenticated
using(exists(select 1 from public.posts p where p.id=post_id));
create policy post_event_shares_insert on public.post_event_shares for insert to authenticated
with check(exists(select 1 from public.posts p join public.profiles u on u.id=p.author_profile_id where p.id=post_id and p.author_profile_id=auth.uid() and p.status='published' and u.status='active' and u.onboarding_completed)
 and exists(select 1 from public.course_events e where e.id=event_id and e.type='sector_event' and e.status='published'));
create function public.share_event_to_feed(target_event_id uuid, request_post_id uuid, thoughts text default '') returns uuid
language plpgsql security invoker set search_path=public,pg_temp as $$
declare created uuid;
begin
 if auth.uid() is null or not exists(select 1 from public.profiles where id=auth.uid() and status='active' and onboarding_completed and profile_type in ('professional','company','training_provider')) then raise exception 'Complete your profile before sharing' using errcode='42501'; end if;
 if request_post_id is null or thoughts is null or char_length(btrim(thoughts))>5000 then raise exception 'Invalid share request' using errcode='22023'; end if;
 perform 1 from public.course_events where id=target_event_id and type='sector_event' and status='published';
 if not found then raise exception 'Event unavailable' using errcode='22023'; end if;
 insert into public.posts(id,author_profile_id,body,status) values(request_post_id,auth.uid(),coalesce(nullif(btrim(thoughts),''),' '),'published') on conflict(id) do nothing returning id into created;
 if created is null and exists(select 1 from public.posts p join public.post_event_shares s on s.post_id=p.id where p.id=request_post_id and p.author_profile_id=auth.uid() and p.status='published' and s.event_id=target_event_id) then return request_post_id; end if;
 if created is null then raise exception 'Share request conflict' using errcode='23505'; end if;
 insert into public.post_event_shares(post_id,event_id) values(request_post_id,target_event_id);
 return request_post_id;
end; $$;
revoke all on function public.share_event_to_feed(uuid,uuid,text) from public,anon;
grant execute on function public.share_event_to_feed(uuid,uuid,text) to authenticated;
commit;
