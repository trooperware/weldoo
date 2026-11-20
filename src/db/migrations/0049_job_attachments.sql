-- V23 J07/J11: private documents linked explicitly to a job; no existing job is changed.
begin;
alter table public.jobs add column attachments jsonb not null default '[]'::jsonb;
create function public.valid_job_attachments(items jsonb, owner_id uuid) returns boolean
language plpgsql immutable set search_path=public as $$
declare item jsonb; seen text[]:='{}'; extension text;
begin
 if jsonb_typeof(items)<>'array' then return false; end if;
 if jsonb_array_length(items)>20 then return false; end if;
 for item in select * from jsonb_array_elements(items) loop
  if jsonb_typeof(item)<>'object' or not(item ?& array['id','name','path','size','type']) then return false; end if;
  if jsonb_typeof(item->'id')<>'string' or (item->>'id')!~'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' or item->>'id'=any(seen) then return false; end if;
  seen:=array_append(seen,item->>'id');
  if jsonb_typeof(item->'name')<>'string' or length(btrim(item->>'name')) not between 1 and 200 or (item->>'name')~E'[\\r\\n/\\\\]' then return false; end if;
  extension:=lower(substring(item->>'name' from '\.([^.]+)$'));
  if extension is null or extension not in ('pdf','doc','docx','txt') then return false; end if;
  if item->>'path' is distinct from owner_id::text||'/'||(item->>'id')||'.'||extension then return false; end if;
  if jsonb_typeof(item->'size')<>'number' then return false; end if;
  if (item->>'size')::numeric not between 1 and 10485760 or trunc((item->>'size')::numeric)<>(item->>'size')::numeric then return false; end if;
  if item->>'type' is distinct from (case extension when 'pdf' then 'application/pdf' when 'doc' then 'application/msword' when 'docx' then 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' else 'text/plain' end) then return false; end if;
 end loop;
 return true;
end $$;
revoke all on function public.valid_job_attachments(jsonb,uuid) from public,anon;
grant execute on function public.valid_job_attachments(jsonb,uuid) to authenticated, service_role;
alter table public.jobs add constraint jobs_valid_attachments check(public.valid_job_attachments(attachments,created_by_profile_id));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('job-attachments','job-attachments',false,10485760,array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','text/plain']);
create policy "job_documents_owner_upload" on storage.objects for insert to authenticated with check(
 bucket_id='job-attachments' and split_part(name,'/',1)=auth.uid()::text
 and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(pdf|doc|docx|txt)$'
 and exists(select 1 from public.profiles p where p.id=auth.uid() and p.profile_type in ('company','training_provider') and p.status='active' and p.onboarding_completed)
);
create policy "job_documents_read" on storage.objects for select to anon,authenticated using(
 bucket_id='job-attachments' and (
  split_part(name,'/',1)=auth.uid()::text
  or exists(select 1 from public.jobs j cross join lateral jsonb_array_elements(j.attachments) a where j.status='published' and a->>'path'=name)
 )
);
create policy "job_documents_owner_remove_unlinked" on storage.objects for delete to authenticated using(
 bucket_id='job-attachments' and split_part(name,'/',1)=auth.uid()::text
 and exists(select 1 from public.profiles p where p.id=auth.uid() and p.profile_type in ('company','training_provider') and p.status='active' and p.onboarding_completed)
 and not exists(select 1 from public.jobs j cross join lateral jsonb_array_elements(j.attachments) a where a->>'path'=name)
);
commit;
