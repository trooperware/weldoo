-- Bounded company management lists; existing RLS and privileges remain in force.
create index if not exists jobs_company_created_id_idx on public.jobs(company_id, created_at desc, id desc);
create index if not exists job_applications_created_id_idx on public.job_applications(created_at desc, id desc);
create index if not exists job_applications_job_created_id_idx on public.job_applications(job_id, created_at desc, id desc);
