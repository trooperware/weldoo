-- Security fix: members could escalate to admin or reactivate a deactivated
-- profile by writing profiles.profile_type/status directly through PostgREST.
-- The RLS policies profiles_insert_own / profiles_update_own_or_admin (0002)
-- check row ownership only, not which columns change.
--
-- Run src/db/checks/0072_profiles_privileged_columns_preflight.sql first and
-- review any unexpected admin profiles before and after applying.
--
-- Rules for requests carrying an end-user JWT (auth.uid() is not null) whose
-- profile is not an active admin:
--   * a profile can never be created as, or changed to/from, 'admin';
--   * a 'deactivated' profile cannot change its own status.
-- Service-role requests, migrations and the SQL editor carry no end-user JWT
-- and are unaffected. Onboarding (onboarding -> active), switching between
-- member types and self-deactivation keep working.
begin;

create or replace function public.profiles_guard_privileged_columns()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if auth.uid() is null or public.current_profile_is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.profile_type = 'admin' then
      raise exception 'Only administrators can assign the admin profile type'
        using errcode = '42501';
    end if;
    return new;
  end if;

  if new.profile_type is distinct from old.profile_type
     and (new.profile_type = 'admin' or old.profile_type = 'admin') then
    raise exception 'Only administrators can change the admin profile type'
      using errcode = '42501';
  end if;

  if old.status = 'deactivated' and new.status is distinct from old.status then
    raise exception 'Only administrators can reactivate a deactivated profile'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.profiles_guard_privileged_columns() from public, anon, authenticated;

drop trigger if exists profiles_guard_privileged_columns on public.profiles;
create trigger profiles_guard_privileged_columns
before insert or update of profile_type, status on public.profiles
for each row execute function public.profiles_guard_privileged_columns();

commit;
