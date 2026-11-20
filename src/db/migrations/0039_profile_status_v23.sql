begin;
alter table public.professional_profiles add column current_status text not null default 'none' check (current_status in ('none','open_to_work','hiring'));
update public.professional_profiles set current_status=case when availability='open_to_opportunities' then 'open_to_work' else 'none' end;
create function public.save_profile_status_v23(selected_status text) returns uuid
language plpgsql security invoker set search_path=public,pg_temp as $$
declare actor uuid:=auth.uid(); kind public.profile_type; entity_count integer;
begin
 if actor is null then raise exception 'Sign in required' using errcode='42501'; end if;
 select profile_type into kind from public.profiles where id=actor and status='active' and onboarding_completed for update;
 if not found then raise exception 'Complete active profile required' using errcode='42501'; end if;
 if selected_status is null or selected_status not in ('none','open_to_work','hiring') or (kind<>'professional' and selected_status='open_to_work') then raise exception 'Invalid status' using errcode='22023'; end if;
 if kind='professional' then
  insert into public.professional_profiles(profile_id,current_status) values(actor,selected_status) on conflict(profile_id) do update set current_status=excluded.current_status;
 elsif kind='company' then
  select count(*) into entity_count from public.companies where owner_profile_id=actor;
  if entity_count<>1 then raise exception 'Company identity unavailable' using errcode='22023'; end if;
  update public.companies set current_status=selected_status where owner_profile_id=actor;
 elsif kind='training_provider' then
  select count(*) into entity_count from public.training_providers where owner_profile_id=actor;
  if entity_count<>1 then raise exception 'School identity unavailable' using errcode='22023'; end if;
  update public.training_providers set current_status=selected_status where owner_profile_id=actor;
 else raise exception 'Member profile required' using errcode='42501'; end if;
 return actor;
end; $$;
revoke all on function public.save_profile_status_v23(text) from public,anon;
grant execute on function public.save_profile_status_v23(text) to authenticated;
commit;
