begin;
create function public.valid_profile_experience_v23(entries jsonb) returns boolean
language plpgsql immutable set search_path=public,pg_temp as $$
declare entry jsonb; field text;
begin
 if entries is null or jsonb_typeof(entries)<>'array' then return false; end if;
 if jsonb_array_length(entries)>50 then return false; end if;
 for entry in select value from jsonb_array_elements(entries) loop
  if jsonb_typeof(entry)<>'object' or (select count(*) from jsonb_object_keys(entry))<>4 then return false; end if;
  foreach field in array array['role','company','period','description'] loop
   if jsonb_typeof(entry->field) is distinct from 'string' or char_length(entry->>field)>(case when field='description' then 4000 when field='period' then 120 else 160 end) then return false; end if;
  end loop;
 end loop;
 return true;
end; $$;
alter table public.professional_profiles add column experience_entries jsonb not null default '[]'::jsonb check (public.valid_profile_experience_v23(experience_entries));
create function public.save_profile_experience_v23(entries jsonb) returns uuid
language plpgsql security invoker set search_path=public,pg_temp as $$
declare actor uuid:=auth.uid(); entry jsonb; field text;
begin
 if actor is null or not exists(select 1 from profiles where id=actor and profile_type='professional' and status='active' and onboarding_completed) then raise exception 'Active professional required' using errcode='42501'; end if;
 if not public.valid_profile_experience_v23(entries) then raise exception 'Invalid entries' using errcode='22023'; end if;
 insert into professional_profiles(profile_id,experience_entries) values(actor,entries) on conflict(profile_id) do update set experience_entries=excluded.experience_entries;
 return actor;
end; $$;
revoke all on function public.save_profile_experience_v23(jsonb) from public,anon;
grant execute on function public.save_profile_experience_v23(jsonb) to authenticated;
commit;
