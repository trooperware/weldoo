-- N07: canonical organisation identity for mutual members, matching People/Message.
-- Upgrade 0019 in place without changing its RPC contract or graph permissions.
begin;

-- Definer rights are required to intersect the target's graph: participant RLS
-- deliberately prevents reading those edges directly. Existing table policies stay intact.
create or replace function public.network_mutual_connections_v21(
  target_profile_ids uuid[], detail_target_profile_id uuid default null, detail_page integer default 1
) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  viewer_id uuid := auth.uid();
  result jsonb;
begin
  if viewer_id is null or not exists (
    select 1 from public.profiles p where p.id = viewer_id and p.status = 'active'
      and p.onboarding_completed and p.profile_type in ('professional','company','training_provider')
  ) then raise exception 'An active member is required.' using errcode = '42501'; end if;
  if target_profile_ids is null or cardinality(target_profile_ids) not between 1 and 50
    or array_position(target_profile_ids, null) is not null
    or detail_page is null or detail_page not between 1 and 100000
    or (detail_target_profile_id is not null and not detail_target_profile_id = any(target_profile_ids))
  then raise exception 'Invalid mutual connection query.' using errcode = '22023'; end if;

  with targets as materialized (
    select p.id from public.profiles p where p.id = any(target_profile_ids) and p.id <> viewer_id
      and p.status = 'active' and p.onboarding_completed
      and p.profile_type in ('professional','company','training_provider')
  ), own_neighbors as materialized (
    select c.recipient_profile_id as id from public.connections c
      where c.requester_profile_id = viewer_id and c.status = 'accepted'
    union
    select c.requester_profile_id from public.connections c
      where c.recipient_profile_id = viewer_id and c.status = 'accepted'
  ), target_neighbors as (
    select t.id as target_id, c.recipient_profile_id as common_id from targets t
      join public.connections c on c.requester_profile_id = t.id and c.status = 'accepted'
    union all
    select t.id, c.requester_profile_id from targets t
      join public.connections c on c.recipient_profile_id = t.id and c.status = 'accepted'
  ), mutuals as materialized (
    select distinct n.target_id, p.id, p.display_name, p.headline, p.avatar_url, p.profile_type
    from target_neighbors n join own_neighbors o on o.id = n.common_id
      join public.profiles p on p.id = o.id
    where p.id <> viewer_id and p.id <> n.target_id and p.status = 'active' and p.onboarding_completed
      and p.profile_type in ('professional','company','training_provider')
  ), counts as (
    select t.id, count(m.id) as total from targets t left join mutuals m on m.target_id = t.id group by t.id
  ), detail_mutuals as materialized (
    select m.* from mutuals m where m.target_id = detail_target_profile_id
  ), company_entities as (
    select c.owner_profile_id, c.id, c.name, c.logo_url,
      count(*) over (partition by c.owner_profile_id) as entity_count
    from public.companies c join detail_mutuals m on m.id = c.owner_profile_id
    where m.profile_type = 'company'
  ), school_entities as (
    select t.owner_profile_id, t.id, t.name, t.logo_url,
      count(*) over (partition by t.owner_profile_id) as entity_count
    from public.training_providers t join detail_mutuals m on m.id = t.owner_profile_id
    where m.profile_type = 'training_provider'
  ), identities as (
    -- A missing/ambiguous organisation retains its account identity and has no
    -- guessed entity URL. A unique entity supplies name/logo, with account avatar
    -- fallback when its logo is null, exactly as loadMemberIdentities does.
    select m.id, coalesce(c.name, t.name, m.display_name) as display_name,
      m.headline, coalesce(c.logo_url, t.logo_url, m.avatar_url) as avatar_url,
      case when m.profile_type = 'professional' then '/professionals/' || m.id::text
        when c.id is not null then '/companies/' || c.id::text
        when t.id is not null then '/training-providers/' || t.id::text
        else null end as href
    from detail_mutuals m
    left join company_entities c on c.owner_profile_id = m.id and c.entity_count = 1
    left join school_entities t on t.owner_profile_id = m.id and t.entity_count = 1
  ), members as (
    -- Resolve the displayed identity before paging; account names cannot move an
    -- organisation to the wrong page. The account UUID remains the stable tie-break.
    select m.* from identities m order by m.display_name, m.id
      limit 20 offset ((detail_page - 1)::bigint * 20)
  ) select jsonb_build_object(
    'counts', coalesce((select jsonb_agg(jsonb_build_object('profileId', c.id, 'count', c.total) order by c.id) from counts c), '[]'::jsonb),
    'members', coalesce((select jsonb_agg(jsonb_build_object(
      'profileId', m.id, 'name', m.display_name, 'headline', m.headline,
      'avatarUrl', m.avatar_url, 'href', m.href
    ) order by m.display_name, m.id) from members m), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;

revoke all on function public.network_mutual_connections_v21(uuid[],uuid,integer) from public, anon;
grant execute on function public.network_mutual_connections_v21(uuid[],uuid,integer) to authenticated;
comment on function public.network_mutual_connections_v21(uuid[],uuid,integer) is
  'N07: canonical organisation identity; current active member only, max 50 targets, counts and optional page of 20 shared accepted active members. No private edges or notes.';
commit;
