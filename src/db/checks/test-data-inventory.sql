-- Read-only. Lists content that looks like QA/validation data, grouped by the
-- account that created it, so you can decide which test accounts to remove.
-- Nothing here deletes data.
with markers(pattern) as (
  values ('%VALIDACI%'), ('%TORCH PREVIEW%'), ('%Lorem ipsum%'), ('%de prova%'),
         ('%de prueba%'), ('%ficticia%'), ('%ficticio%'), ('%No aplicar%')
),
test_content as (
  select 'post' as kind, p.author_profile_id as owner_id, p.id, left(p.body, 80) as label, p.created_at
  from public.posts p where exists (select 1 from markers m where p.body ilike m.pattern)
  union all
  select 'job', j.created_by_profile_id, j.id, left(j.title, 80), j.created_at
  from public.jobs j where exists (select 1 from markers m where j.title ilike m.pattern or j.description ilike m.pattern)
  union all
  select case when c.type = 'sector_event' then 'event' else 'course' end, c.created_by_profile_id, c.id, left(c.title, 80), c.created_at
  from public.course_events c
  where c.title = 'Title' or exists (select 1 from markers m where c.title ilike m.pattern or c.description ilike m.pattern)
  union all
  select 'product', mp.owner_id, mp.id, left(mp.name, 80), mp.created_at
  from public.marketplace_products mp where exists (select 1 from markers m where mp.name ilike m.pattern)
)
-- 1) Accounts that own test content.
select pr.id as profile_id, pr.display_name, pr.profile_type, u.email,
       count(*) filter (where t.kind = 'post') as posts,
       count(*) filter (where t.kind = 'job') as jobs,
       count(*) filter (where t.kind = 'event') as events,
       count(*) filter (where t.kind = 'course') as courses,
       count(*) filter (where t.kind = 'product') as products
from test_content t
join public.profiles pr on pr.id = t.owner_id
left join auth.users u on u.id = pr.id
group by pr.id, pr.display_name, pr.profile_type, u.email
order by count(*) desc;

-- 2) Detail: uncomment to list every matching item.
-- (repeat the CTE above, then)
-- select kind, label, created_at, owner_id from test_content order by owner_id, kind, created_at;
