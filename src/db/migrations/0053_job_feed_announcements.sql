begin;
alter table public.jobs add column announce_to_feed boolean not null default false;
create table public.job_feed_announcements (
 job_id uuid primary key references public.jobs(id) on delete cascade,
 post_id uuid references public.posts(id) on delete set null
);
alter table public.job_feed_announcements enable row level security;
grant select,insert on public.job_feed_announcements to authenticated;
create policy job_announcements_owner_read on public.job_feed_announcements for select to authenticated using(exists(select 1 from public.jobs j where j.id=job_id and public.can_manage_job_organisation(j.company_id,j.training_provider_id)));
create policy job_announcements_owner_insert on public.job_feed_announcements for insert to authenticated with check(exists(select 1 from public.jobs j join public.posts p on p.id=post_id where j.id=job_id and j.status='published' and j.created_by_profile_id=auth.uid() and p.author_profile_id=auth.uid() and public.can_manage_job_organisation(j.company_id,j.training_provider_id)));
create function public.announce_published_job() returns trigger language plpgsql security invoker set search_path=public,pg_temp as $$
declare post_uuid uuid; summary text; mode_label text; type_label text;
begin
 if not new.announce_to_feed or new.status<>'published' then return new;end if;
 if auth.uid() is null or auth.uid()<>new.created_by_profile_id or not public.can_manage_job_organisation(new.company_id,new.training_provider_id) then return new;end if;
 if exists(select 1 from public.job_feed_announcements where job_id=new.id) then return new;end if;
 mode_label:=case new.work_mode when 'on_site' then 'On-site' when 'hybrid' then 'Hybrid' when 'remote' then 'Remote' else null end;
 type_label:=case new.contract_type when 'full_time' then 'Full-time' when 'part_time' then 'Part-time' when 'contract' then 'Contract' when 'internship' then 'Internship' when 'temporary' then 'Temporary' when 'freelance' then 'Freelance' else null end;
 summary:='💼 We''re hiring: '||new.title||E'\n'||concat_ws(' · ',mode_label,type_label,nullif(new.location,''));
 if new.salary_visible and nullif(new.salary_text,'') is not null then summary:=summary||E'\n'||new.salary_text;end if;
 if nullif(new.description,'') is not null then summary:=summary||E'\n\n'||left(new.description,200)||case when length(new.description)>200 then '…' else '' end;end if;
 insert into public.posts(author_profile_id,body,status) values(new.created_by_profile_id,summary,'published') returning id into post_uuid;
 insert into public.job_feed_announcements(job_id,post_id) values(new.id,post_uuid);
 return new;
end $$;
revoke all on function public.announce_published_job() from public,anon;
grant execute on function public.announce_published_job() to authenticated;
create trigger jobs_announce_publication after insert or update on public.jobs for each row execute function public.announce_published_job();
commit;
