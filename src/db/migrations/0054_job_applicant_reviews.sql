begin;
create table public.job_applicant_reviews (
 application_id uuid primary key references public.job_applications(id) on delete cascade,
 stage text not null check(stage in ('applied','reviewed','selected','discarded')),
 private_note text not null default '' check(length(private_note)<=5000),
 updated_at timestamptz not null default now()
);
alter table public.job_applicant_reviews enable row level security;
grant select,insert,update on public.job_applicant_reviews to authenticated;
create policy applicant_reviews_owner_read on public.job_applicant_reviews for select to authenticated using(exists(select 1 from public.job_applications a join public.jobs j on j.id=a.job_id where a.id=application_id and public.can_manage_job_organisation(j.company_id,j.training_provider_id)));
create policy applicant_reviews_owner_insert on public.job_applicant_reviews for insert to authenticated with check(exists(select 1 from public.job_applications a join public.jobs j on j.id=a.job_id where a.id=application_id and public.can_manage_job_organisation(j.company_id,j.training_provider_id)));
create policy applicant_reviews_owner_update on public.job_applicant_reviews for update to authenticated using(exists(select 1 from public.job_applications a join public.jobs j on j.id=a.job_id where a.id=application_id and public.can_manage_job_organisation(j.company_id,j.training_provider_id))) with check(exists(select 1 from public.job_applications a join public.jobs j on j.id=a.job_id where a.id=application_id and public.can_manage_job_organisation(j.company_id,j.training_provider_id)));
create function public.job_applicants_page(target_job_id uuid, target_stage text default 'applied', page_number integer default 1) returns jsonb language plpgsql stable security invoker set search_path=public,pg_temp as $$
declare result jsonb;
begin
 if not exists(select 1 from public.jobs j where j.id=target_job_id and j.status<>'removed' and public.can_manage_job_organisation(j.company_id,j.training_provider_id)) then raise exception 'Job unavailable' using errcode='42501';end if;
 if target_stage not in ('applied','reviewed','selected','discarded') or page_number not between 1 and 10000 then raise exception 'Invalid applicants filter' using errcode='22023';end if;
 with applicants as(
 select a.id,a.applicant_profile_id,a.created_at,coalesce(r.stage,case a.status when 'viewed' then 'reviewed' when 'contacted' then 'reviewed' when 'rejected' then 'discarded' else 'applied' end) as stage,coalesce(r.private_note,'') as private_note,r.updated_at as review_updated_at,coalesce(p.display_name,'Profile unavailable') as display_name,p.headline,p.avatar_url
 from public.job_applications a left join public.profiles p on p.id=a.applicant_profile_id left join public.job_applicant_reviews r on r.application_id=a.id where a.job_id=target_job_id
 ), paged as(select * from applicants where stage=target_stage order by created_at desc,id offset (page_number-1)*20 limit 20)
 select jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(paged) order by created_at desc,id) from paged),'[]'::jsonb),'total',(select count(*) from applicants),'counts',jsonb_build_object('applied',(select count(*)from applicants where stage='applied'),'reviewed',(select count(*)from applicants where stage='reviewed'),'selected',(select count(*)from applicants where stage='selected'),'discarded',(select count(*)from applicants where stage='discarded')),'hasMore',(select count(*) from applicants where stage=target_stage)>page_number*20) into result;
 return result;
end $$;
revoke all on function public.job_applicants_page(uuid,text,integer) from public,anon;
grant execute on function public.job_applicants_page(uuid,text,integer) to authenticated;
commit;
