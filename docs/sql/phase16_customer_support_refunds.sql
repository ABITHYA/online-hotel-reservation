-- Phase 16: customer support and refund request tracking.
-- Refund approval is not refund execution. Provider execution/webhook integration
-- must be supplied by the payment module before requests can reach refunded.

create table if not exists public.customer_complaints (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete restrict,
  booking_id uuid references public.bookings(id) on delete set null,
  subject text not null check (char_length(btrim(subject)) between 3 and 160),
  category text not null check (category in ('booking','payment','refund','hotel','account','other')),
  description text not null check (char_length(btrim(description)) between 10 and 5000),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status text not null default 'open' check (status in ('open','in_progress','resolved','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists complaints_customer_created_idx on public.customer_complaints(customer_id, created_at desc);
create index if not exists complaints_status_created_idx on public.customer_complaints(status, created_at desc);

create table if not exists public.complaint_messages (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.customer_complaints(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete restrict,
  body text not null check (char_length(btrim(body)) between 1 and 5000),
  is_internal boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists complaint_messages_thread_idx on public.complaint_messages(complaint_id, created_at);

create table if not exists public.complaint_events (
  id bigint generated always as identity primary key,
  complaint_id uuid not null references public.customer_complaints(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  event_type text not null check (event_type in ('created','status_changed','admin_note','customer_reply','admin_reply')),
  from_status text,
  to_status text,
  note text,
  is_internal boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists complaint_events_thread_idx on public.complaint_events(complaint_id, created_at);

create table if not exists public.refund_requests (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete restrict,
  booking_id uuid not null references public.bookings(id) on delete restrict,
  payment_id uuid not null references public.payments(id) on delete restrict,
  reason text not null check (char_length(btrim(reason)) between 5 and 2000),
  amount numeric(12,2) not null check (amount > 0),
  currency varchar(3) not null check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'requested'
    check (status in ('requested','approved','processing','refunded','failed','rejected')),
  decision_reason text,
  provider_refund_id text,
  requested_at timestamptz not null default now(),
  approved_at timestamptz,
  processing_at timestamptz,
  completed_at timestamptz,
  rejected_at timestamptz,
  updated_at timestamptz not null default now()
);
create index if not exists refund_requests_customer_created_idx on public.refund_requests(customer_id, requested_at desc);
create index if not exists refund_requests_status_created_idx on public.refund_requests(status, requested_at desc);
create unique index if not exists refund_requests_active_payment_uk on public.refund_requests(payment_id)
  where status in ('requested','approved','processing');
create unique index if not exists refund_requests_provider_refund_uk on public.refund_requests(provider_refund_id)
  where provider_refund_id is not null;

create table if not exists public.refund_events (
  id bigint generated always as identity primary key,
  refund_request_id uuid not null references public.refund_requests(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  event_type text not null check (event_type in ('requested','approved','rejected','processing','refunded','failed')),
  from_status text,
  to_status text not null,
  note text,
  provider_refund_id text,
  created_at timestamptz not null default now()
);
create index if not exists refund_events_request_idx on public.refund_events(refund_request_id, created_at);

alter table public.customer_complaints enable row level security;
alter table public.complaint_messages enable row level security;
alter table public.complaint_events enable row level security;
alter table public.refund_requests enable row level security;
alter table public.refund_events enable row level security;

revoke all on public.customer_complaints, public.complaint_messages, public.complaint_events,
  public.refund_requests, public.refund_events from public, anon, authenticated;
grant select on public.customer_complaints, public.complaint_messages, public.complaint_events,
  public.refund_requests, public.refund_events to authenticated;
grant select, insert, update, delete on public.customer_complaints, public.complaint_messages,
  public.complaint_events, public.refund_requests, public.refund_events to service_role;
grant usage, select on sequence public.complaint_events_id_seq, public.refund_events_id_seq to service_role;

create policy complaints_select_own on public.customer_complaints for select to authenticated
  using (customer_id = (select auth.uid()));
create policy complaints_insert_own on public.customer_complaints for insert to authenticated
  with check (customer_id = (select auth.uid()) and status = 'open'
    and (booking_id is null or exists (select 1 from public.bookings b
      where b.id = booking_id and b.user_id = (select auth.uid()))));
create policy complaint_messages_select_customer on public.complaint_messages for select to authenticated
  using (is_internal = false and exists (select 1 from public.customer_complaints c
    where c.id = complaint_id and c.customer_id = (select auth.uid())));
create policy complaint_messages_insert_customer on public.complaint_messages for insert to authenticated
  with check (is_internal = false and author_id = (select auth.uid()) and exists (
    select 1 from public.customer_complaints c where c.id = complaint_id
      and c.customer_id = (select auth.uid()) and c.status in ('open','in_progress')));
create policy complaint_events_select_customer on public.complaint_events for select to authenticated
  using (is_internal = false and exists (select 1 from public.customer_complaints c
    where c.id = complaint_id and c.customer_id = (select auth.uid())));
create policy refund_requests_select_own on public.refund_requests for select to authenticated
  using (customer_id = (select auth.uid()));
create policy refund_events_select_own on public.refund_events for select to authenticated
  using (exists (select 1 from public.refund_requests r
    where r.id = refund_request_id and r.customer_id = (select auth.uid())));

comment on table public.refund_requests is
  'Refund request/approval tracking only. A trusted provider refund service and webhook must record processing/refunded/failed.';

create or replace function public.admin_set_complaint_status(
  p_complaint_id uuid, p_admin_id uuid, p_status text, p_note text default null
) returns public.customer_complaints
language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_row public.customer_complaints; v_from text;
begin
  if not exists (select 1 from public.profiles where id = p_admin_id and role = 'admin') then
    raise exception 'administrator required' using errcode = '42501';
  end if;
  if p_status not in ('open','in_progress','resolved','rejected') then
    raise exception 'invalid complaint status' using errcode = '22023';
  end if;
  select * into v_row from public.customer_complaints where id = p_complaint_id for update;
  if not found then return null; end if;
  v_from := v_row.status;
  update public.customer_complaints set status = p_status, updated_at = now()
    where id = p_complaint_id returning * into v_row;
  insert into public.complaint_events(complaint_id, actor_id, event_type, from_status, to_status, note)
    values (p_complaint_id, p_admin_id, 'status_changed', v_from, p_status,
      nullif(left(btrim(coalesce(p_note,'')), 1000), ''));
  return v_row;
end; $$;

create or replace function public.create_customer_complaint(
  p_customer_id uuid, p_booking_id uuid, p_subject text, p_category text,
  p_description text, p_priority text
) returns public.customer_complaints
language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_row public.customer_complaints;
begin
  if not exists (select 1 from public.profiles where id = p_customer_id and role = 'customer') then
    raise exception 'customer required' using errcode = '42501';
  end if;
  if p_booking_id is not null and not exists (
    select 1 from public.bookings where id = p_booking_id and user_id = p_customer_id
  ) then raise exception 'booking not owned' using errcode = '42501'; end if;
  insert into public.customer_complaints(customer_id, booking_id, subject, category, description, priority)
    values (p_customer_id, p_booking_id, btrim(p_subject), p_category, btrim(p_description), p_priority)
    returning * into v_row;
  insert into public.complaint_events(complaint_id, actor_id, event_type, to_status, note)
    values (v_row.id, p_customer_id, 'created', v_row.status, 'Customer submitted a support request');
  return v_row;
end; $$;

create or replace function public.add_complaint_message(
  p_complaint_id uuid, p_actor_id uuid, p_body text, p_internal boolean
) returns public.complaint_messages
language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_complaint public.customer_complaints; v_role text; v_message public.complaint_messages;
  v_event text;
begin
  select * into v_complaint from public.customer_complaints where id = p_complaint_id for update;
  if not found then return null; end if;
  select role into v_role from public.profiles where id = p_actor_id;
  if v_role = 'admin' then
    v_event := case when p_internal then 'admin_note' else 'admin_reply' end;
  elsif p_actor_id = v_complaint.customer_id and not p_internal
      and v_complaint.status in ('open','in_progress') then
    v_event := 'customer_reply';
  else
    raise exception 'not allowed to reply' using errcode = '42501';
  end if;
  insert into public.complaint_messages(complaint_id, author_id, body, is_internal)
    values (p_complaint_id, p_actor_id, btrim(p_body), p_internal) returning * into v_message;
  insert into public.complaint_events(complaint_id, actor_id, event_type, note, is_internal)
    values (p_complaint_id, p_actor_id, v_event, btrim(p_body), p_internal);
  update public.customer_complaints set updated_at = now() where id = p_complaint_id;
  return v_message;
end; $$;

create or replace function public.create_refund_request(
  p_customer_id uuid, p_booking_id uuid, p_payment_id uuid,
  p_reason text, p_amount numeric, p_currency varchar
) returns public.refund_requests
language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_payment public.payments; v_booking public.bookings; v_reserved numeric;
  v_request public.refund_requests;
begin
  select * into v_payment from public.payments where id = p_payment_id for update;
  if not found or v_payment.booking_id <> p_booking_id or v_payment.status <> 'paid'
     or v_payment.currency <> p_currency or p_amount is null or p_amount <= 0
     or p_amount <> round(p_amount, 2) then
    raise exception 'payment is not eligible' using errcode = '22023';
  end if;
  select * into v_booking from public.bookings where id = p_booking_id and user_id = p_customer_id;
  if not found then raise exception 'booking not owned' using errcode = '42501'; end if;
  if v_booking.payment_status <> 'paid' then
    raise exception 'booking payment is not verified' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = p_customer_id and role = 'customer') then
    raise exception 'customer required' using errcode = '42501';
  end if;
  select coalesce(sum(amount), 0) into v_reserved from public.refund_requests
    where payment_id = p_payment_id and status in ('requested','approved','processing','refunded');
  if p_amount > v_payment.amount - v_reserved then
    raise exception 'refund amount exceeds captured balance' using errcode = '22023';
  end if;
  insert into public.refund_requests(customer_id, booking_id, payment_id, reason, amount, currency)
    values (p_customer_id, p_booking_id, p_payment_id, btrim(p_reason), p_amount, p_currency)
    returning * into v_request;
  insert into public.refund_events(refund_request_id, actor_id, event_type, to_status, note)
    values (v_request.id, p_customer_id, 'requested', 'requested', btrim(p_reason));
  return v_request;
end; $$;

create or replace function public.admin_decide_refund(
  p_refund_id uuid, p_admin_id uuid, p_decision text, p_reason text
) returns public.refund_requests
language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_request public.refund_requests; v_payment public.payments; v_reserved numeric;
  v_next text;
begin
  if not exists (select 1 from public.profiles where id = p_admin_id and role = 'admin') then
    raise exception 'administrator required' using errcode = '42501';
  end if;
  if p_decision not in ('approved','rejected') or char_length(btrim(coalesce(p_reason,''))) not between 5 and 1000 then
    raise exception 'invalid refund decision or reason' using errcode = '22023';
  end if;
  select * into v_request from public.refund_requests where id = p_refund_id for update;
  if not found then return null; end if;
  if v_request.status <> 'requested' then
    raise exception 'refund request is no longer pending' using errcode = '40001';
  end if;
  v_next := p_decision;
  if p_decision = 'approved' then
    select * into v_payment from public.payments where id = v_request.payment_id for update;
    select coalesce(sum(amount), 0) into v_reserved from public.refund_requests
      where payment_id = v_request.payment_id and id <> v_request.id
        and status in ('requested','approved','processing','refunded');
    if v_payment.status <> 'paid' or v_payment.currency <> v_request.currency
       or v_request.amount > v_payment.amount - v_reserved then
      raise exception 'refund amount is no longer eligible' using errcode = '22023';
    end if;
  end if;
  update public.refund_requests set status = v_next, decision_reason = btrim(p_reason),
    approved_at = case when v_next = 'approved' then now() else approved_at end,
    rejected_at = case when v_next = 'rejected' then now() else rejected_at end,
    updated_at = now() where id = p_refund_id returning * into v_request;
  insert into public.refund_events(refund_request_id, actor_id, event_type, from_status, to_status, note)
    values (p_refund_id, p_admin_id, v_next, 'requested', v_next, btrim(p_reason));
  return v_request;
end; $$;

revoke all on function public.admin_set_complaint_status(uuid, uuid, text, text) from public, anon, authenticated;
revoke all on function public.create_customer_complaint(uuid, uuid, text, text, text, text) from public, anon, authenticated;
revoke all on function public.add_complaint_message(uuid, uuid, text, boolean) from public, anon, authenticated;
revoke all on function public.create_refund_request(uuid, uuid, uuid, text, numeric, varchar) from public, anon, authenticated;
revoke all on function public.admin_decide_refund(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.admin_set_complaint_status(uuid, uuid, text, text) to service_role;
grant execute on function public.create_customer_complaint(uuid, uuid, text, text, text, text) to service_role;
grant execute on function public.add_complaint_message(uuid, uuid, text, boolean) to service_role;
grant execute on function public.create_refund_request(uuid, uuid, uuid, text, numeric, varchar) to service_role;
grant execute on function public.admin_decide_refund(uuid, uuid, text, text) to service_role;
