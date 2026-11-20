begin;
create table public.marketplace_inquiries (
 conversation_id uuid primary key references public.message_conversations(id) on delete cascade,
 product_id uuid references public.marketplace_products(id) on delete set null,
 buyer_id uuid not null references public.profiles(id) on delete cascade, seller_id uuid not null references public.profiles(id) on delete cascade,
 request_id uuid not null unique, check(buyer_id<>seller_id)
);
alter table public.marketplace_inquiries enable row level security;
create policy inquiry_read on public.marketplace_inquiries for select to authenticated using(auth.uid() in (buyer_id,seller_id));
grant select on public.marketplace_inquiries to authenticated;
create function public.marketplace_conversation_pair(thread_id uuid,a uuid,b uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.marketplace_inquiries i where i.conversation_id=thread_id and ((i.buyer_id=a and i.seller_id=b) or (i.buyer_id=b and i.seller_id=a)));
$$;
revoke all on function public.marketplace_conversation_pair(uuid,uuid,uuid) from public, anon, authenticated;
create or replace function public.enforce_direct_message_participants()
returns trigger language plpgsql security definer set search_path = '' as $$
declare creator_id uuid; existing_id uuid; participant_count integer;
begin
  if tg_op = 'UPDATE' then
    if new.id <> old.id or new.conversation_id <> old.conversation_id or new.profile_id <> old.profile_id or new.created_at <> old.created_at then
      raise exception 'Conversation participant identity cannot change.' using errcode = '42501';
    end if;
    return new;
  end if;
  select c.created_by_profile_id into creator_id from public.message_conversations c where c.id = new.conversation_id for update;
  select count(*) into participant_count from public.message_conversation_participants p where p.conversation_id = new.conversation_id;
  if creator_id is distinct from auth.uid() or participant_count >= 2 then
    raise exception 'Only the creator can initialize a direct conversation.' using errcode = '42501';
  end if;
  if participant_count = 0 then
    if new.profile_id <> creator_id then raise exception 'The creator must be the first participant.' using errcode = '42501'; end if;
  else
    select p.profile_id into existing_id from public.message_conversation_participants p where p.conversation_id = new.conversation_id;
    if existing_id <> creator_id or new.profile_id = creator_id or (not public.marketplace_conversation_pair(new.conversation_id, creator_id, new.profile_id) and not exists (
      select 1 from public.connections c where c.status = 'accepted' and (
        (c.requester_profile_id = creator_id and c.recipient_profile_id = new.profile_id)
        or (c.recipient_profile_id = creator_id and c.requester_profile_id = new.profile_id)
      )
    )) then raise exception 'An accepted direct connection is required.' using errcode = '42501'; end if;
  end if;
  if not exists (select 1 from public.profiles p where p.id = new.profile_id and p.status = 'active' and p.onboarding_completed
      and p.profile_type in ('professional','company','training_provider')) then
    raise exception 'An active member is required.' using errcode = '42501';
  end if;
  return new;
end;
$$;
create or replace function public.message_sender_is_conversation_participant()
returns trigger language plpgsql security definer set search_path = '' as $$
declare peer_id uuid;
begin
  if not exists (select 1 from public.message_conversation_participants p
    where p.conversation_id = new.conversation_id and p.profile_id = new.sender_profile_id)
    or (select count(*) from public.message_conversation_participants p where p.conversation_id = new.conversation_id) <> 2
  then raise exception 'A direct conversation participant is required.' using errcode = '42501'; end if;
  select p.profile_id into peer_id from public.message_conversation_participants p
    where p.conversation_id = new.conversation_id and p.profile_id <> new.sender_profile_id;
  if (select count(*) from public.profiles p where p.id in (new.sender_profile_id, peer_id)
      and p.status = 'active' and p.onboarding_completed
      and p.profile_type in ('professional','company','training_provider')) <> 2
  then raise exception 'Active, complete member profiles are required.' using errcode = '42501'; end if;
  perform c.id from public.connections c where c.status = 'accepted' and (
    (c.requester_profile_id = new.sender_profile_id and c.recipient_profile_id = peer_id)
    or (c.recipient_profile_id = new.sender_profile_id and c.requester_profile_id = peer_id)
  ) for key share;
  if not found and not public.marketplace_conversation_pair(new.conversation_id,new.sender_profile_id,peer_id) then raise exception 'Private messages require an accepted connection.' using errcode = '42501'; end if;
  return new;
end;
$$;

create or replace function public.send_direct_message(recipient_profile_id uuid, message_body text)
returns table (conversation_id uuid, message_id uuid, sender_profile_id uuid, body text, created_at timestamptz, deleted_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare
  viewer_id uuid := auth.uid();
  target_id uuid := recipient_profile_id;
  normalized_body text := btrim(coalesce(message_body, ''));
  target_conversation_id uuid;
  inserted_message public.messages%rowtype;
begin
  if viewer_id is null then raise exception 'Sign in to send a message.' using errcode = '42501'; end if;
  if recipient_profile_id is null or recipient_profile_id = viewer_id then
    raise exception 'Choose another Weldoo member.' using errcode = '22023'; end if;
  if char_length(normalized_body) not between 1 and 4000 then
    raise exception 'Message must be between 1 and 4000 characters.' using errcode = '22023'; end if;

  -- Both directions lock the same unique active pair before finding/creating a
  -- conversation. A second first-send waits; removing the connection also waits.
  perform c.id from public.connections c where c.status = 'accepted' and (
    (c.requester_profile_id = viewer_id and c.recipient_profile_id = target_id)
    or (c.recipient_profile_id = viewer_id and c.requester_profile_id = target_id)
  ) for update;
  if not found then raise exception 'Private messages require an accepted connection.' using errcode = '42501'; end if;
  if (select count(*) from public.profiles p where p.id in (viewer_id, target_id)
      and p.status = 'active' and p.onboarding_completed
      and p.profile_type in ('professional','company','training_provider')) <> 2
  then raise exception 'Active, complete member profiles are required.' using errcode = '42501'; end if;

  select c.id into target_conversation_id from public.message_conversations c
  join public.message_conversation_participants mine on mine.conversation_id = c.id and mine.profile_id = viewer_id
  join public.message_conversation_participants peer on peer.conversation_id = c.id and peer.profile_id = target_id
  where not exists(select 1 from public.marketplace_inquiries i where i.conversation_id=c.id) and (select count(*) from public.message_conversation_participants p where p.conversation_id = c.id) = 2
  order by c.created_at, c.id limit 1;

  if target_conversation_id is null then
    insert into public.message_conversations(created_by_profile_id) values(viewer_id) returning id into target_conversation_id;
    insert into public.message_conversation_participants(conversation_id, profile_id, last_read_at)
      values(target_conversation_id, viewer_id, now()),(target_conversation_id, target_id, null);
  end if;
  insert into public.messages(body, conversation_id, sender_profile_id)
    values(normalized_body, target_conversation_id, viewer_id) returning * into inserted_message;
  update public.message_conversation_participants p set last_read_at = now()
    where p.conversation_id = target_conversation_id and p.profile_id = viewer_id;
  return query select target_conversation_id, inserted_message.id, inserted_message.sender_profile_id,
    inserted_message.body, inserted_message.created_at, inserted_message.deleted_at;
end;
$$;


create function public.send_marketplace_inquiry(product uuid,message_body text,request uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare seller uuid; thread uuid; existing_buyer uuid;
begin
 if not public.marketplace_member() then raise exception 'Active member required' using errcode='42501'; end if;
 if length(btrim(message_body)) not between 1 and 4000 or request is null then raise exception 'Invalid message'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(request::text,0));
 select conversation_id,buyer_id into thread,existing_buyer from public.marketplace_inquiries where request_id=request;
 if thread is not null then
  if existing_buyer<>auth.uid() then raise exception 'Invalid request' using errcode='42501';end if;
  return thread;
 end if;
 select owner_id into seller from public.marketplace_products where id=product and status='published' for key share;
 if seller is null or seller=auth.uid() then raise exception 'Choose another company product' using errcode='42501';end if;
 insert into public.message_conversations(created_by_profile_id) values(auth.uid()) returning id into thread;
 insert into public.marketplace_inquiries values(thread,product,auth.uid(),seller,request);
 insert into public.message_conversation_participants(conversation_id,profile_id,last_read_at) values(thread,auth.uid(),now()),(thread,seller,null);
 insert into public.messages(conversation_id,sender_profile_id,body) values(thread,auth.uid(),btrim(message_body));
 return thread;
end; $$;
revoke all on function public.send_marketplace_inquiry(uuid,text,uuid) from public, anon, authenticated;
grant execute on function public.send_marketplace_inquiry(uuid,text,uuid) to authenticated;
commit;
