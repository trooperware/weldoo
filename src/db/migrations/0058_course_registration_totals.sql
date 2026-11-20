begin;
-- External registration totals are supplied by a trusted import, never inferred from saves/interest.
create table public.course_registration_totals (
 course_id uuid primary key references public.course_events(id) on delete cascade,
 registered_count integer not null check(registered_count>=0)
);
alter table public.course_registration_totals enable row level security;
grant all on public.course_registration_totals to service_role;
create or replace function public.academy_catalog_metadata(course_ids uuid[]) returns jsonb language sql stable security definer set search_path=public,pg_temp as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'cover_path',c.cover_path,'rating',r.rating,'enrolled_count',(select count(*) from public.course_enrollments e where e.course_id=c.id),'registered_count',t.registered_count)),'[]'::jsonb)
 from public.course_events c left join public.course_catalog_ratings r on r.course_id=c.id left join public.course_registration_totals t on t.course_id=c.id
 where c.id=any(course_ids) and c.status='published' and c.type<>'sector_event' and cardinality(course_ids)<=100;
$$;
commit;
