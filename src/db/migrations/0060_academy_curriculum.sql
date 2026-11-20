begin;
-- Course material is separate from public catalogue metadata and private learner progress.
create table public.course_curricula (
 course_id uuid primary key references public.course_events(id) on delete cascade,
 chapters jsonb not null default '[]' check(jsonb_typeof(chapters)='array' and jsonb_array_length(chapters)<=100 and octet_length(chapters::text)<=2000000),
 updated_at timestamptz not null default now()
);
alter table public.course_curricula enable row level security;
grant select on public.course_curricula to anon,authenticated;
grant insert,update,delete on public.course_curricula to authenticated;
grant all on public.course_curricula to service_role;
create policy curriculum_read on public.course_curricula for select to anon,authenticated using(exists(select 1 from public.course_events c where c.id=course_id and c.type='online_course' and c.status='published'));
create policy curriculum_owner on public.course_curricula for all to authenticated using(exists(select 1 from public.course_events c where c.id=course_id and c.type='online_course' and public.can_manage_academy(c.training_provider_id))) with check(exists(select 1 from public.course_events c where c.id=course_id and c.type='online_course' and public.can_manage_academy(c.training_provider_id)));
commit;
