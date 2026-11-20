begin;
-- Enrolment identity is private. Registration/progress writes are added by the learning tasks.
create table public.course_enrollments (
 id uuid primary key default gen_random_uuid(),
 course_id uuid not null references public.course_events(id) on delete cascade,
 profile_id uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 unique(course_id,profile_id)
);
alter table public.course_enrollments enable row level security;
grant select on public.course_enrollments to authenticated;
create policy course_enrollments_self_read on public.course_enrollments for select to authenticated using(profile_id=auth.uid());
-- Verified/imported aggregate ratings only; no rating editor or invented ratings.
create table public.course_catalog_ratings (
 course_id uuid primary key references public.course_events(id) on delete cascade,
 rating numeric(2,1) not null check(rating between 0 and 5)
);
alter table public.course_catalog_ratings enable row level security;
grant all on public.course_enrollments,public.course_catalog_ratings to service_role;
create function public.academy_catalog_metadata(course_ids uuid[]) returns jsonb language sql stable security definer set search_path=public,pg_temp as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'cover_path',c.cover_path,'rating',r.rating,'enrolled_count',(select count(*) from public.course_enrollments e where e.course_id=c.id))),'[]'::jsonb)
 from public.course_events c left join public.course_catalog_ratings r on r.course_id=c.id
 where c.id=any(course_ids) and c.status='published' and c.type<>'sector_event' and cardinality(course_ids)<=100;
$$;
revoke all on function public.academy_catalog_metadata(uuid[]) from public;
grant execute on function public.academy_catalog_metadata(uuid[]) to anon,authenticated;
commit;
