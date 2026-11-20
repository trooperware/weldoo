begin;
alter table public.profiles
  add column cover_position_x double precision not null default 50 check (cover_position_x between 0 and 100),
  add column cover_position_y double precision not null default 50 check (cover_position_y between 0 and 100);
alter table public.companies
  add column cover_position_x double precision not null default 50 check (cover_position_x between 0 and 100),
  add column cover_position_y double precision not null default 50 check (cover_position_y between 0 and 100);
alter table public.training_providers
  add column cover_position_x double precision not null default 50 check (cover_position_x between 0 and 100),
  add column cover_position_y double precision not null default 50 check (cover_position_y between 0 and 100);
create function public.save_profile_cover_v23(image_url text, position_x double precision, position_y double precision) returns uuid
language plpgsql security invoker set search_path=public,pg_temp as $$
declare actor uuid := auth.uid(); kind public.profile_type; existing_url text; entity_count integer;
begin
  if actor is null then raise exception 'Sign in required' using errcode='42501'; end if;
  select profile_type,cover_url into kind,existing_url from public.profiles
    where id=actor and status='active' and onboarding_completed for update;
  if not found then raise exception 'Complete active profile required' using errcode='42501'; end if;
  if position_x is null or position_y is null or not (position_x between 0 and 100 and position_y between 0 and 100) then
    raise exception 'Invalid cover position' using errcode='22023';
  end if;
  if kind='company' then
    select count(*) into entity_count from public.companies where owner_profile_id=actor;
    if entity_count<>1 then raise exception 'Company identity unavailable' using errcode='22023'; end if;
    select cover_url into existing_url from public.companies where owner_profile_id=actor for update;
  elsif kind='training_provider' then
    select count(*) into entity_count from public.training_providers where owner_profile_id=actor;
    if entity_count<>1 then raise exception 'School identity unavailable' using errcode='22023'; end if;
    select cover_url into existing_url from public.training_providers where owner_profile_id=actor for update;
  elsif kind<>'professional' then raise exception 'Member profile required' using errcode='42501';
  end if;
  if image_url is not null and image_url is distinct from existing_url and image_url !~ ('^https?://[^/]+/storage/v1/object/public/covers/' || actor::text || '/[a-zA-Z0-9_-]+[.]webp$') then
    raise exception 'Invalid owned cover' using errcode='22023';
  end if;
  if image_url is null then position_x:=50; position_y:=50; end if;
  if kind='company' then
    update public.companies set cover_url=image_url,cover_position_x=position_x,cover_position_y=position_y where owner_profile_id=actor;
  elsif kind='training_provider' then
    update public.training_providers set cover_url=image_url,cover_position_x=position_x,cover_position_y=position_y where owner_profile_id=actor;
  end if;
  update public.profiles set cover_url=image_url,cover_position_x=position_x,cover_position_y=position_y where id=actor;
  return actor;
end;
$$;
revoke all on function public.save_profile_cover_v23(text,double precision,double precision) from public,anon;
grant execute on function public.save_profile_cover_v23(text,double precision,double precision) to authenticated;
commit;
