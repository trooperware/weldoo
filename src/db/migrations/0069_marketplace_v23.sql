begin;
create table public.marketplace_categories(category text not null,subcategory text not null,primary key(category,subcategory));
insert into public.marketplace_categories values
('welding-eq','MIG/MAG welding machines'),
('welding-eq','TIG welding machines'),
('welding-eq','Electrode welding equipment'),
('welding-eq','Spot welding'),
('welding-eq','Stud welding'),
('welding-eq','Plasma welding'),
('welding-eq','Laser welding'),
('welding-eq','Robotic welding'),
('welding-eq','Welding systems & equipment'),
('welding-eq','Welding torches & accessories'),
('welding-eq','Generators'),
('cutting-eq','Plasma cutting'),
('cutting-eq','Laser cutting'),
('cutting-eq','Oxy-fuel cutting'),
('cutting-eq','Flame cutting'),
('cutting-eq','Waterjet cutting'),
('cutting-eq','CNC cutting systems'),
('cutting-eq','Pipe cutting systems'),
('cutting-eq','Cutting torches & consumables'),
('consumables','Welding wire'),
('consumables','Welding electrodes'),
('consumables','TIG rods'),
('consumables','Filler metals'),
('consumables','Brazing & soldering materials'),
('consumables','Contact tips'),
('consumables','Gas nozzles'),
('consumables','Wear parts'),
('consumables','Abrasives'),
('automation','Welding Robots & Cells'),
('automation','Welding Cobots'),
('automation','Positioners'),
('automation','Rotary tables'),
('automation','Automation systems'),
('automation','CNC systems'),
('automation','Programming & simulation software'),
('automation','Sensors & vision systems'),
('safety','Welding helmets'),
('safety','Protective clothing'),
('safety','Welding gloves'),
('safety','Respiratory protection'),
('safety','Extraction systems'),
('safety','Workplace protection'),
('safety','Noise protection'),
('gases','Shielding gases'),
('gases','Industrial gases'),
('gases','Gas cylinders'),
('gases','Gas supply systems'),
('gases','Pressure regulators'),
('gases','Hoses & gas fittings'),
('workshop','Welding fume extraction'),
('workshop','Welding tables'),
('workshop','Clamping systems'),
('workshop','Positioners'),
('workshop','Fixtures'),
('workshop','Inspection & measurement equipment'),
('workshop','Workshop tools'),
('services','Welding'),
('services','Cutting'),
('services','CNC machining'),
('services','Fabrication & fixture construction'),
('services','Repair welding'),
('services','Machine repair'),
('services','Maintenance & service'),
('services','Weld inspection & testing'),
('services','Engineering & design'),
('services','Training & welding courses'),
('services','Certification-related services'),
('services','Industrial consulting');
revoke all on public.marketplace_categories from public, anon, authenticated;
grant select on public.marketplace_categories to authenticated;
create table public.marketplace_products (
 id uuid primary key, owner_id uuid not null references public.profiles(id) on delete cascade,
 name text not null check(length(btrim(name)) between 1 and 180),
 category text not null, subcategory text not null, foreign key(category,subcategory) references public.marketplace_categories, brand text not null default '',
 description text not null check(length(btrim(description)) between 1 and 20000),
 is_new boolean not null default false, is_special_offer boolean not null default false,
 status text not null check(status in ('draft','published')), specs jsonb not null default '[]',
 images uuid[] not null default '{}', documents uuid[] not null default '{}',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(jsonb_typeof(specs)='array' and jsonb_array_length(specs)<=80),
 check(cardinality(images)<=6 and cardinality(documents)<=20)
);
create table public.marketplace_assets (
 id uuid primary key, owner_id uuid not null references public.profiles(id) on delete cascade,
 name text not null, size integer not null check(size between 1 and 10485760),
 kind text not null check(kind in ('image','document')), path text not null unique,
 created_at timestamptz not null default now()
);
create function public.marketplace_member() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles where id=auth.uid() and status='active' and onboarding_completed and profile_type in ('professional','company','training_provider'));
$$;
create function public.marketplace_company() returns boolean language sql stable security definer set search_path='' as $$
 select public.marketplace_member() and exists(select 1 from public.profiles where id=auth.uid() and profile_type='company');
$$;
alter table public.marketplace_products enable row level security;
alter table public.marketplace_assets enable row level security;
create policy marketplace_read on public.marketplace_products for select to authenticated using(public.marketplace_member() and (status='published' or owner_id=auth.uid()));
create policy marketplace_create on public.marketplace_products for insert to authenticated with check(public.marketplace_company() and owner_id=auth.uid());
create policy marketplace_update on public.marketplace_products for update to authenticated using(public.marketplace_company() and owner_id=auth.uid()) with check(public.marketplace_company() and owner_id=auth.uid());
create policy marketplace_delete on public.marketplace_products for delete to authenticated using(public.marketplace_company() and owner_id=auth.uid());
create policy marketplace_asset_read on public.marketplace_assets for select to authenticated using(public.marketplace_member() and (owner_id=auth.uid() or exists(select 1 from public.marketplace_products p where p.status='published' and (marketplace_assets.id=any(p.images) or marketplace_assets.id=any(p.documents)))));
create policy marketplace_asset_create on public.marketplace_assets for insert to authenticated with check(public.marketplace_company() and owner_id=auth.uid() and path=auth.uid()::text||'/'||id::text);
grant select,insert,update,delete on public.marketplace_products to authenticated;
grant select,insert on public.marketplace_assets to authenticated;
create function public.marketplace_validate_product() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' and (new.owner_id<>old.owner_id or new.id<>old.id) then raise exception 'Product ownership cannot change'; end if;
 if exists(select 1 from jsonb_array_elements(new.specs) s where jsonb_typeof(s)<>'array' or jsonb_array_length(s)<>2 or jsonb_typeof(s->0)<>'string' or jsonb_typeof(s->1)<>'string' or length(btrim(s->>0)) not between 1 and 120 or length(btrim(s->>1)) not between 1 and 1000) then raise exception 'Invalid specifications';end if;
 if exists(select 1 from unnest(new.images) a where not exists(select 1 from public.marketplace_assets s where s.id=a and s.owner_id=new.owner_id and s.kind='image'))
 or exists(select 1 from unnest(new.documents) a where not exists(select 1 from public.marketplace_assets s where s.id=a and s.owner_id=new.owner_id and s.kind='document')) then raise exception 'Invalid product assets'; end if;
 new.updated_at=now(); return new;
end; $$;
create trigger marketplace_validate before insert or update on public.marketplace_products for each row execute function public.marketplace_validate_product();
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('marketplace','marketplace',false,10485760,array['image/webp','application/pdf']);
create policy marketplace_storage_insert on storage.objects for insert to authenticated with check(bucket_id='marketplace' and public.marketplace_company() and (storage.foldername(name))[1]=auth.uid()::text);
create policy marketplace_storage_read on storage.objects for select to authenticated using(bucket_id='marketplace' and exists(select 1 from public.marketplace_assets a where a.path=storage.objects.name));
revoke all on function public.marketplace_validate_product() from public, anon, authenticated;
revoke all on function public.marketplace_member(),public.marketplace_company() from public, anon, authenticated;
grant execute on function public.marketplace_member(),public.marketplace_company() to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('marketplace-staging','marketplace-staging',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf']);
create policy marketplace_stage_insert on storage.objects for insert to authenticated with check(bucket_id='marketplace-staging' and public.marketplace_company() and (storage.foldername(name))[1]=auth.uid()::text);
create policy marketplace_stage_read on storage.objects for select to authenticated using(bucket_id='marketplace-staging' and public.marketplace_company() and (storage.foldername(name))[1]=auth.uid()::text);
create policy marketplace_stage_delete on storage.objects for delete to authenticated using(bucket_id='marketplace-staging' and public.marketplace_company() and (storage.foldername(name))[1]=auth.uid()::text);
commit;
