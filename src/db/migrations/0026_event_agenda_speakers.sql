-- Bounded event-only program data; keeps legacy agenda text and existing RLS/ownership.
-- Management uses 0023; independent of optional 0022/0024/0025.
create function public.valid_event_program(items jsonb, kind text) returns boolean
language plpgsql immutable set search_path=public,pg_temp as $$
declare item jsonb; primary_key text; secondary_key text; max_rows integer; primary_limit integer; secondary_limit integer;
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
    if (item-array[primary_key,secondary_key])<>'{}'::jsonb
       or jsonb_typeof(item->primary_key) is distinct from 'string'
       or jsonb_typeof(item->secondary_key) is distinct from 'string' then return false; end if;
    if char_length(item->>primary_key) not between 1 and primary_limit
       or char_length(item->>secondary_key)>secondary_limit
       or item->>primary_key<>btrim(item->>primary_key)
       or item->>secondary_key<>btrim(item->>secondary_key)
       or (item->>primary_key) ~ '^[[:space:]]*$' then return false; end if;
  end loop;
  return true;
end $$;
alter table public.course_events
  add column agenda_days jsonb not null default '[]'::jsonb,
  add column speakers jsonb not null default '[]'::jsonb,
  add constraint course_events_agenda_days_check check (public.valid_event_program(agenda_days,'days')),
  add constraint course_events_speakers_check check (public.valid_event_program(speakers,'speakers')),
  add constraint course_events_program_type_check check (type='sector_event' or (agenda_days='[]'::jsonb and speakers='[]'::jsonb));
