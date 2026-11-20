-- Reposts reference live originals; no snapshots of withdrawn content.
begin;
create table public.post_reposts (
  post_id uuid primary key references public.posts(id) on delete cascade,
  original_post_id uuid references public.posts(id) on delete set null,
  constraint post_reposts_not_self check (post_id <> original_post_id)
);
create index post_reposts_original_idx on public.post_reposts(original_post_id);
alter table public.post_reposts enable row level security;
grant select on public.post_reposts to anon, authenticated;
grant insert on public.post_reposts to authenticated;
create policy post_reposts_read on public.post_reposts for select to anon, authenticated
using (exists(select 1 from public.posts p where p.id=post_id));
create policy post_reposts_insert on public.post_reposts for insert to authenticated
with check (
 exists(select 1 from public.posts p join public.profiles u on u.id=p.author_profile_id
 where p.id=post_id and p.author_profile_id=auth.uid() and p.status='published'
 and u.status='active' and u.onboarding_completed)
 and exists(select 1 from public.posts p where p.id=original_post_id and p.status='published')
);
create function public.create_feed_repost(source_post_id uuid, thoughts text default '') returns uuid
language plpgsql security invoker set search_path=public,pg_temp as $$
declare target uuid; created uuid;
begin
 if auth.uid() is null or not exists(select 1 from public.profiles where id=auth.uid() and status='active' and onboarding_completed) then
  raise exception 'Complete your profile before reposting' using errcode='42501';
 end if;
 if thoughts is null or char_length(btrim(thoughts))>5000 then raise exception 'Invalid repost text' using errcode='22023'; end if;
 -- RLS and the relationship insert policy both require a visible published source.
 select id into target from public.posts where id=source_post_id and status='published';
 if target is null then raise exception 'Original post unavailable' using errcode='22023'; end if;
 -- Flatten a repost to its root instead of creating recursive embeds.
 if exists(select 1 from public.post_reposts where post_id=target) then
  select original_post_id into target from public.post_reposts where post_id=target;
  perform 1 from public.posts where id=target and status='published';
  if not found then raise exception 'Original post unavailable' using errcode='22023'; end if;
 end if;
 insert into public.posts(author_profile_id,body,status) values(auth.uid(),coalesce(nullif(btrim(thoughts),''),' '),'published') returning id into created;
 insert into public.post_reposts(post_id,original_post_id) values(created,target);
 return created;
end; $$;
revoke all on function public.create_feed_repost(uuid,text) from public,anon;
grant execute on function public.create_feed_repost(uuid,text) to authenticated;
commit;
