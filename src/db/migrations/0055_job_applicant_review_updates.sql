begin;
create function public.update_job_applicant_review(target_application_id uuid,expected_updated_at timestamptz default null,target_stage text default null,target_note text default null) returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare application public.job_applications; review public.job_applicant_reviews; next_stage text;
begin
 select a.* into application from public.job_applications a join public.jobs j on j.id=a.job_id where a.id=target_application_id and j.status<>'removed' and public.can_manage_job_organisation(j.company_id,j.training_provider_id) for update of a;
 if not found then raise exception 'Application unavailable' using errcode='42501';end if;
 if (target_stage is null and target_note is null) or (target_stage is not null and target_stage not in ('applied','reviewed','selected','discarded')) or length(target_note)>5000 then raise exception 'Invalid review update' using errcode='22023';end if;
 select * into review from public.job_applicant_reviews where application_id=target_application_id;
 if review.updated_at is distinct from expected_updated_at then raise exception 'Review changed; reload before saving' using errcode='40001';end if;
 next_stage:=coalesce(target_stage,review.stage,case application.status when 'viewed' then 'reviewed' when 'contacted' then 'reviewed' when 'rejected' then 'discarded' else 'applied' end);
 insert into public.job_applicant_reviews(application_id,stage,private_note,updated_at) values(application.id,next_stage,coalesce(target_note,review.private_note,''),clock_timestamp()) on conflict(application_id) do update set stage=excluded.stage,private_note=excluded.private_note,updated_at=excluded.updated_at returning * into review;
 return to_jsonb(review);
end $$;
revoke all on function public.update_job_applicant_review(uuid,timestamptz,text,text) from public,anon;
grant execute on function public.update_job_applicant_review(uuid,timestamptz,text,text) to authenticated;
commit;
