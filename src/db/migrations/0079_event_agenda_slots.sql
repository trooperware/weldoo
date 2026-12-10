-- Extend the existing validator for both events and in-person courses.
begin;
create or replace function public.valid_event_program(items jsonb, kind text) returns boolean
language plpgsql immutable set search_path=public,pg_temp as $$
declare item jsonb; slot jsonb; primary_key text; secondary_key text; max_rows integer; primary_limit integer; secondary_limit integer; allowed_keys text[]; extra_key text;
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
    if kind='days' then allowed_keys:=allowed_keys||array['startTime','endTime','description','slots']; else allowed_keys:=allowed_keys||array['photoPath']; end if;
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
      if item ? 'slots' then
        if jsonb_typeof(item->'slots') <> 'array' then return false; end if;
        if jsonb_array_length(item->'slots') = 0 then return false; end if;
        for slot in select value from jsonb_array_elements(item->'slots') loop
          if jsonb_typeof(slot)<>'object' then return false; end if;
          if (slot-array['startTime','endTime','description'])<>'{}'::jsonb then return false; end if;
          foreach extra_key in array array['startTime','endTime'] loop
            if jsonb_typeof(slot->extra_key) is distinct from 'string' or
               (slot->>extra_key <> '' and slot->>extra_key !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$') then return false; end if;
          end loop;
          if slot ? 'description' and (jsonb_typeof(slot->'description') <> 'string' or char_length(slot->>'description')>2000) then return false; end if;
        end loop;
      end if;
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
commit;
