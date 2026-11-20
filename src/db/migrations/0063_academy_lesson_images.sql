begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('academy-lesson-images','academy-lesson-images',false,3145728,array['image/webp']);
create policy academy_lesson_images_insert on storage.objects for insert to authenticated with check(bucket_id='academy-lesson-images' and public.can_create_courses() and name ~ ('^'||auth.uid()::text||'/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$'));
create policy academy_lesson_images_owner_read on storage.objects for select to authenticated using(bucket_id='academy-lesson-images' and public.can_create_courses() and split_part(name,'/',1)=auth.uid()::text);
create policy academy_lesson_images_published_read on storage.objects for select to anon,authenticated using(bucket_id='academy-lesson-images' and exists(select 1 from public.course_curricula cur join public.course_events c on c.id=cur.course_id where c.status='published' and c.type='online_course' and jsonb_path_exists(cur.chapters,'$[*].lessons[*].blocks[*] ? (@.img == $image)',jsonb_build_object('image','/api/academy/lesson-images/'||name))));
create function public.check_course_lesson_images() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare block jsonb; path text; creator uuid;
begin
 select created_by_profile_id into creator from public.course_events where id=new.course_id;
 for block in select b from jsonb_array_elements(new.chapters) ch cross join lateral jsonb_array_elements(ch->'lessons') l cross join lateral jsonb_array_elements(l->'blocks') b loop
  if block->>'img' like '/api/academy/lesson-images/%' then
   path:=substring(block->>'img' from length('/api/academy/lesson-images/')+1);
   if split_part(path,'/',1) is distinct from creator::text or not exists(select 1 from storage.objects where bucket_id='academy-lesson-images' and name=path) then raise exception 'Lesson image must exist and belong to the course creator' using errcode='23514'; end if;
  end if;
 end loop;
 return new;
end $$;
revoke all on function public.check_course_lesson_images() from public;
create trigger course_curricula_check_images before insert or update on public.course_curricula for each row execute function public.check_course_lesson_images();
commit;
