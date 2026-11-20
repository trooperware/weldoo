-- Save only profile photos, atomically keeping organisation identity in sync.
begin;
create function public.save_profile_photo_v23(photo_url text) returns uuid
language plpgsql security invoker set search_path=public,pg_temp as $$
declare actor uuid := auth.uid(); kind public.profile_type; entity_count integer;
begin
  if actor is null then raise exception 'Sign in required' using errcode='42501'; end if;
  select profile_type into kind from public.profiles
    where id=actor and status='active' and onboarding_completed for update;
  if not found then raise exception 'Complete active profile required' using errcode='42501'; end if;
  if photo_url is null or photo_url !~ ('^https?://[^/]+/storage/v1/object/public/avatars/' || actor::text || '/[a-zA-Z0-9_-]+[.]webp$') then
    raise exception 'Invalid owned photo' using errcode='22023';
  end if;
  if kind='company' then
    select count(*) into entity_count from public.companies where owner_profile_id=actor;
    if entity_count<>1 then raise exception 'Company identity unavailable' using errcode='22023'; end if;
    update public.companies set logo_url=photo_url where owner_profile_id=actor;
  elsif kind='training_provider' then
    select count(*) into entity_count from public.training_providers where owner_profile_id=actor;
    if entity_count<>1 then raise exception 'School identity unavailable' using errcode='22023'; end if;
    update public.training_providers set logo_url=photo_url where owner_profile_id=actor;
  elsif kind<>'professional' then
    raise exception 'Member profile required' using errcode='42501';
  end if;
  update public.profiles set avatar_url=photo_url where id=actor;
  return actor;
end;
$$;
revoke all on function public.save_profile_photo_v23(text) from public,anon;
grant execute on function public.save_profile_photo_v23(text) to authenticated;
commit;
