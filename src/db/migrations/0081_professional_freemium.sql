begin;

-- Keep pre-existing members' access. Only the service role manages upgrades.
create table public.professional_plans (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  plan text not null check (plan in ('freemium','professional'))
);
alter table public.professional_plans enable row level security;
revoke all on public.professional_plans from public, anon, authenticated;
grant select on public.professional_plans to authenticated;
grant select,insert,update,delete on public.professional_plans to service_role;
create policy read_own_plan on public.professional_plans for select to authenticated using (profile_id=auth.uid());

create function public.initialize_professional_plan_v29() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.profile_type='professional' and new.onboarding_completed then
    insert into public.professional_plans values(new.id,'freemium') on conflict do nothing;
  end if;
  return new;
end $$;
revoke all on function public.initialize_professional_plan_v29() from public,anon,authenticated;
create trigger initialize_professional_plan after insert or update of profile_type,onboarding_completed on public.profiles
for each row execute function public.initialize_professional_plan_v29();
insert into public.professional_plans select id,'professional' from public.profiles where profile_type='professional' and onboarding_completed;

create function public.is_freemium_v29() returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.professional_plans m join public.profiles p on p.id=m.profile_id where m.profile_id=auth.uid() and m.plan='freemium');
$$;
revoke all on function public.is_freemium_v29() from public;
grant execute on function public.is_freemium_v29() to authenticated,anon,service_role;

create function public.keep_freemium_profile_type_v29() returns trigger language plpgsql set search_path='' as $$
begin
  if old.id=auth.uid() and new.profile_type<>old.profile_type and public.is_freemium_v29() then
    raise exception using errcode='42501',message='A managed plan change is required.';
  end if;
  return new;
end $$;
create trigger keep_freemium_profile_type before update of profile_type on public.profiles
for each row execute function public.keep_freemium_profile_type_v29();

-- Applies inside existing publishing/messaging RPCs as well as ordinary writes.
create function public.enforce_freemium_write_v29() returns trigger language plpgsql set search_path='' as $$
begin
  if public.is_freemium_v29() then
    if tg_table_name='connections' and tg_op='UPDATE' then
      if old.recipient_profile_id=auth.uid() and old.status='pending' and new.status='rejected'
        and (to_jsonb(old)-array['updated_at','responded_at','status']) = (to_jsonb(new)-array['updated_at','responded_at','status'])
        then return new; end if;
    end if;
    raise exception using errcode='42501',message='A Professional plan is required for this action.';
  end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['posts','comments','likes','saved_items','connections','contact_requests','messages','message_conversations',
    'message_conversation_participants','marketplace_inquiries','job_applications','course_event_interests','course_enrollments',
    'course_lesson_progress','course_catalog_ratings','post_reposts','post_event_shares'] loop
    execute format('create trigger freemium_write before insert or update or delete on public.%I for each row execute function public.enforce_freemium_write_v29()',t);
  end loop;
  foreach t in array array['messages','message_conversations','message_conversation_participants','marketplace_inquiries','course_curricula'] loop
    execute format('create policy premium_read on public.%I as restrictive for select to authenticated using (not (select public.is_freemium_v29()))',t);
  end loop;
end $$;
create policy premium_curriculum_guest on public.course_curricula as restrictive for select to anon using(false);
create policy premium_market_documents on public.marketplace_assets as restrictive for select to authenticated
using(kind='image' or not (select public.is_freemium_v29()));
create policy premium_media_read on storage.objects as restrictive for select to authenticated
using(bucket_id not in ('academy-lesson-images','job-attachments') or not (select public.is_freemium_v29()));
create policy premium_media_guest on storage.objects as restrictive for select to anon
using(bucket_id not in ('academy-lesson-images','job-attachments'));
create policy premium_feed_edit on storage.objects as restrictive for update to authenticated
using(bucket_id not in ('post-images','post-videos') or not (select public.is_freemium_v29()))
with check(bucket_id not in ('post-images','post-videos') or not (select public.is_freemium_v29()));
create policy premium_feed_remove on storage.objects as restrictive for delete to authenticated
using(bucket_id not in ('post-images','post-videos') or not (select public.is_freemium_v29()));
create policy premium_feed_upload on storage.objects as restrictive for insert to authenticated
with check(bucket_id not in ('post-images','post-videos') or not (select public.is_freemium_v29()));
commit;
