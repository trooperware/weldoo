begin;
create table public.course_lesson_progress (
 course_id uuid not null references public.course_events(id) on delete cascade,
 profile_id uuid not null references public.profiles(id) on delete cascade,
 lesson_id text not null check(length(lesson_id) between 1 and 80),
 completed_at timestamptz not null default now(),
 primary key(course_id,profile_id,lesson_id)
);
alter table public.course_lesson_progress enable row level security;
grant select on public.course_lesson_progress to authenticated;
grant all on public.course_lesson_progress to service_role;
create policy progress_self_read on public.course_lesson_progress for select to authenticated using(profile_id=auth.uid());
create function public.set_course_lesson_progress(course_uuid uuid,lesson_key text,is_complete boolean,quiz_answers jsonb default '{}'::jsonb) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare lesson jsonb; block jsonb; question jsonb; bi integer:=0; qi integer; answer jsonb;
begin
 if not exists(select 1 from public.profiles where id=auth.uid() and status='active' and onboarding_completed and profile_type in ('professional','company','training_provider')) then raise exception 'Active member required' using errcode='42501'; end if;
 if not exists(select 1 from public.course_events where id=course_uuid and type='online_course' and status='published') then raise exception 'Course unavailable' using errcode='42501'; end if;
 if is_complete is null or lesson_key is null or length(lesson_key)>80 or jsonb_typeof(quiz_answers) is distinct from 'object' or octet_length(quiz_answers::text)>100000 then raise exception 'Invalid progress' using errcode='22023'; end if;
 select l into lesson from public.course_curricula cur cross join lateral jsonb_array_elements(cur.chapters) ch cross join lateral jsonb_array_elements(ch->'lessons') l where cur.course_id=course_uuid and l->>'id'=lesson_key;
 if lesson is null then raise exception 'Lesson unavailable' using errcode='22023'; end if;
 if is_complete then
  for block in select value from jsonb_array_elements(coalesce(lesson->'blocks','[]')) loop
   if block->>'type'='quiz' then
    if jsonb_typeof(block->'questions') is distinct from 'array' or jsonb_array_length(block->'questions')=0 then raise exception 'Quiz unavailable' using errcode='22023'; end if;
    answer:=quiz_answers->bi::text;
    if jsonb_typeof(answer) is distinct from 'array' or jsonb_array_length(answer)<>jsonb_array_length(block->'questions') then raise exception 'Complete the quiz first' using errcode='22023'; end if;
    qi:=0;
    for question in select value from jsonb_array_elements(block->'questions') loop
     if jsonb_typeof(answer->qi) is distinct from 'number' or answer->qi is distinct from question->'correct' then raise exception 'Complete the quiz first' using errcode='22023'; end if;
     qi:=qi+1;
    end loop;
   end if;
   bi:=bi+1;
  end loop;
  insert into public.course_enrollments(course_id,profile_id) values(course_uuid,auth.uid()) on conflict(course_id,profile_id) do nothing;
  insert into public.course_lesson_progress(course_id,profile_id,lesson_id) values(course_uuid,auth.uid(),lesson_key) on conflict(course_id,profile_id,lesson_id) do nothing;
 else
  delete from public.course_lesson_progress where course_id=course_uuid and profile_id=auth.uid() and lesson_id=lesson_key;
 end if;
 return coalesce((select jsonb_agg(lesson_id order by lesson_id) from public.course_lesson_progress where course_id=course_uuid and profile_id=auth.uid()),'[]'::jsonb);
end;
$$;
revoke all on function public.set_course_lesson_progress(uuid,text,boolean,jsonb) from public;
grant execute on function public.set_course_lesson_progress(uuid,text,boolean,jsonb) to authenticated;
commit;
