-- Requires 0044 and Storage. Private speaker photographs, with creator ownership checks.
begin;
create or replace function public.valid_event_program(items jsonb, kind text) returns boolean
language plpgsql immutable set search_path=public,pg_temp as $$
declare item jsonb; primary_key text; secondary_key text; max_rows integer; primary_limit integer; secondary_limit integer; allowed_keys text[]; extra_key text;
begin
  if kind='days' then
    primary_key:='title'; secondary_key:='timeRange'; max_rows:=14; primary_limit:=180; secondary_limit:=80;
  elsif kind='speakers' then
    primary_key:='name'; secondary_key:='role'; max_rows:=24; primary_limit:=120; secondary_limit:=180;
  else return false; end if;
  if items is null or jsonb_typeof(items)<>'array' then return false; end if;
  if jsonb_array_length(items)>max_rows then return false; end if;
  for item in select value from jsonb_array_elements(items) loop
    if jsonb_typeof(item)<>'object' then return false; end if;
    allowed_keys:=array[primary_key,secondary_key];
    if kind='days' then allowed_keys:=allowed_keys||array['startTime','endTime','description']; else allowed_keys:=allowed_keys||array['photoPath']; end if;
    if kind='speakers' and item ? 'photoPath' and (jsonb_typeof(item->'photoPath') is distinct from 'string' or (item->>'photoPath') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$') then return false; end if;
    if (item-allowed_keys)<>'{}'::jsonb
       or jsonb_typeof(item->primary_key) is distinct from 'string'
       or jsonb_typeof(item->secondary_key) is distinct from 'string' then return false; end if;
    if char_length(item->>primary_key) not between 1 and primary_limit
       or char_length(item->>secondary_key)>secondary_limit
       or item->>primary_key<>btrim(item->>primary_key)
       or item->>secondary_key<>btrim(item->>secondary_key)
       or (item->>primary_key) ~ '^[[:space:]]*$' then return false; end if;
    if kind='days' then
      foreach extra_key in array array['startTime','endTime','description'] loop
        if item ? extra_key then
          if jsonb_typeof(item->extra_key) is distinct from 'string' or item->>extra_key<>btrim(item->>extra_key) then return false; end if;
          if extra_key='description' then
            if char_length(item->>extra_key)>2000 then return false; end if;
          elsif item->>extra_key<>'' and (item->>extra_key) !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then return false;
          end if;
        end if;
      end loop;
    end if;
  end loop;
  return true;
end $$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('event-speaker-photos','event-speaker-photos',false,3145728,array['image/webp']);

create policy event_speaker_photos_insert_centre on storage.objects for insert to authenticated with check (
  bucket_id='event-speaker-photos' and name ~ ('^'||auth.uid()::text||'/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$')
  and exists(select 1 from public.training_providers t where t.owner_profile_id=auth.uid() and public.can_manage_academy(t.id))
);
create policy event_speaker_photos_read on storage.objects for select to anon,authenticated using (
  bucket_id='event-speaker-photos' and (
    (split_part(name,'/',1)=auth.uid()::text and exists(select 1 from public.training_providers t join public.profiles p on p.id=t.owner_profile_id where p.id=auth.uid() and p.profile_type='training_provider' and p.status='active' and p.onboarding_completed))
    or exists(select 1 from public.course_events e where e.speakers @> jsonb_build_array(jsonb_build_object('photoPath',name)) and e.type='sector_event' and e.status='published')
  )
);
-- No UPDATE policy: replacing a cover always creates a new path.
create policy event_speaker_photos_delete_unlinked on storage.objects for delete to authenticated using (
  bucket_id='event-speaker-photos' and split_part(name,'/',1)=auth.uid()::text
  and exists(select 1 from public.training_providers t where t.owner_profile_id=auth.uid() and public.can_manage_academy(t.id))
  and not exists(select 1 from public.course_events e where e.speakers @> jsonb_build_array(jsonb_build_object('photoPath',name)))
);


create index course_events_speaker_photos_idx on public.course_events using gin(speakers jsonb_path_ops) where type='sector_event';
create function public.check_event_speaker_assets() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare speaker jsonb; asset text;
begin
 for speaker in select value from jsonb_array_elements(new.speakers) loop
  asset:=speaker->>'photoPath';
  if asset is not null and (split_part(asset,'/',1)<>new.created_by_profile_id::text or not exists(select 1 from storage.objects where bucket_id='event-speaker-photos' and name=asset)) then
   raise exception 'Speaker photo must belong to the event creator and exist' using errcode='23514';
  end if;
 end loop;
 return new;
end $$;
revoke all on function public.check_event_speaker_assets() from public;
create trigger course_events_check_speaker_assets before insert or update of speakers on public.course_events for each row execute function public.check_event_speaker_assets();
commit;
