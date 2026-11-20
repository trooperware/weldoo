-- Restrict job writes and applications to active completed members; preserve active admin management.
create function public.can_manage_jobs(company_uuid uuid) returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.companies c join public.profiles p on p.id=c.owner_profile_id where c.id=company_uuid and p.id=auth.uid() and p.profile_type='company' and p.status='active' and p.onboarding_completed);
$$;
create function public.can_apply_jobs() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.profiles p where p.id=auth.uid() and p.profile_type='professional' and p.status='active' and p.onboarding_completed);
$$;
revoke all on function public.can_manage_jobs(uuid),public.can_apply_jobs() from public;
grant execute on function public.can_manage_jobs(uuid),public.can_apply_jobs() to authenticated;
drop policy "jobs_insert_company_owner" on public.jobs;
create policy "jobs_insert_company_owner" on public.jobs for insert to authenticated with check(created_by_profile_id=auth.uid() and public.can_manage_jobs(company_id));
drop policy "jobs_update_company_owner_or_admin" on public.jobs;
create policy "jobs_update_company_owner_or_admin" on public.jobs for update to authenticated using(public.can_manage_jobs(company_id) or public.current_profile_is_admin()) with check(public.can_manage_jobs(company_id) or public.current_profile_is_admin());
drop policy "jobs_delete_company_owner_or_admin" on public.jobs;
create policy "jobs_delete_company_owner_or_admin" on public.jobs for delete to authenticated using(public.can_manage_jobs(company_id) or public.current_profile_is_admin());
drop policy "job_applications_insert_applicant_on_visible_job" on public.job_applications;
create policy "job_applications_insert_applicant_on_visible_job" on public.job_applications for insert to authenticated with check(applicant_profile_id=auth.uid() and public.can_apply_jobs() and exists(select 1 from public.jobs j where j.id=job_id and j.status='published' and j.application_mode in ('weldoo','both') and (j.application_deadline is null or j.application_deadline >= (now() at time zone 'UTC')::date)));
drop policy "job_applications_update_company_owner_or_admin" on public.job_applications;
create policy "job_applications_update_company_owner_or_admin" on public.job_applications for update to authenticated using(public.current_profile_is_admin() or exists(select 1 from public.jobs j where j.id=job_id and public.can_manage_jobs(j.company_id))) with check(public.current_profile_is_admin() or exists(select 1 from public.jobs j where j.id=job_id and public.can_manage_jobs(j.company_id)));
create function public.protect_job_identity() returns trigger language plpgsql set search_path=public as $$
begin
 if auth.uid() is not null and not public.current_profile_is_admin() and (new.company_id is distinct from old.company_id or new.created_by_profile_id is distinct from old.created_by_profile_id) then raise exception 'Job company and creator cannot be changed' using errcode='23514';end if;return new;
end $$;
create trigger jobs_protect_identity before update on public.jobs for each row execute function public.protect_job_identity();
create function public.protect_application_content() returns trigger language plpgsql set search_path=public as $$
begin
 if auth.uid() is not null and not public.current_profile_is_admin() and (to_jsonb(new)-array['status','viewed_at','updated_at']) is distinct from (to_jsonb(old)-array['status','viewed_at','updated_at']) then raise exception 'Application content cannot be changed by the employer' using errcode='23514';end if;return new;
end $$;
create trigger job_applications_protect_content before update on public.job_applications for each row execute function public.protect_application_content();
