-- Narrow Academy writes to active, onboarded training-provider owners.
-- Read visibility and existing active-admin management remain unchanged.
create or replace function public.can_manage_academy(provider_uuid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.training_providers t
    join public.profiles p on p.id = t.owner_profile_id
    where t.id = provider_uuid and p.id = auth.uid()
      and p.profile_type = 'training_provider' and p.status = 'active'
      and p.onboarding_completed = true
  );
$$;
revoke all on function public.can_manage_academy(uuid) from public;
grant execute on function public.can_manage_academy(uuid) to authenticated;

drop policy "course_events_insert_provider_owner" on public.course_events;
create policy "course_events_insert_provider_owner" on public.course_events
for insert to authenticated with check (
  created_by_profile_id = auth.uid() and public.can_manage_academy(training_provider_id)
);
drop policy "course_events_update_provider_owner_or_admin" on public.course_events;
create policy "course_events_update_provider_owner_or_admin" on public.course_events
for update to authenticated
using (public.can_manage_academy(training_provider_id) or public.current_profile_is_admin())
with check (public.can_manage_academy(training_provider_id) or public.current_profile_is_admin());
drop policy "course_events_delete_provider_owner_or_admin" on public.course_events;
create policy "course_events_delete_provider_owner_or_admin" on public.course_events
for delete to authenticated using (
  public.can_manage_academy(training_provider_id) or public.current_profile_is_admin()
);

create or replace function public.protect_academy_organizer()
returns trigger language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null and not public.current_profile_is_admin()
     and (new.training_provider_id is distinct from old.training_provider_id
       or new.created_by_profile_id is distinct from old.created_by_profile_id) then
    raise exception 'Academy organizer and creator cannot be changed' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger course_events_protect_organizer before update on public.course_events
for each row execute function public.protect_academy_organizer();
