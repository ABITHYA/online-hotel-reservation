-- Phase 17: full customer refunds through Razorpay.
-- Manual application only. Do not run automatically; this draft is unapplied.
--
-- Supplier cancellation is not implemented. The refund claim RPC therefore
-- accepts only paid bookings still in payment_verified with no supplier
-- booking history. It atomically cancels that not-yet-submitted local booking
-- before any Razorpay request. Confirmed, confirming and needs_review bookings
-- are deliberately ineligible until supplier cancellation/reconciliation is
-- implemented.
--
-- Refund API timeouts and expired creating claims become needs_review. They
-- are never automatically retried. The provider idempotency key is retained
-- for audit, but this application does not issue a second provider request.

create table public.booking_refunds (
  id uuid not null default gen_random_uuid(),
  booking_id uuid not null,
  payment_id uuid not null,
  initiated_by uuid not null,
  idempotency_key text not null,
  razorpay_refund_id text null,
  amount_paise bigint not null,
  currency char(3) not null,
  status text not null default 'creating',
  failure_code text null,
  failure_description text null,
  processing_token uuid null,
  lease_expires_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint booking_refunds_pkey primary key (id),
  constraint booking_refunds_booking_id_fkey
    foreign key (booking_id) references public.bookings(id) on delete restrict,
  constraint booking_refunds_payment_id_fkey
    foreign key (payment_id) references public.payments(id) on delete restrict,
  constraint booking_refunds_initiated_by_fkey
    foreign key (initiated_by) references public.profiles(id) on delete restrict,
  constraint booking_refunds_booking_id_key unique (booking_id),
  constraint booking_refunds_payment_id_key unique (payment_id),
  constraint booking_refunds_idempotency_key_key unique (idempotency_key),
  constraint booking_refunds_razorpay_refund_id_key unique (razorpay_refund_id),
  constraint booking_refunds_amount_paise_check check (amount_paise > 0),
  constraint booking_refunds_currency_check check (currency = 'INR'),
  constraint booking_refunds_status_check
    check (status in ('creating', 'pending', 'processed', 'failed', 'needs_review')),
  constraint booking_refunds_claim_check check (
    (status = 'creating' and processing_token is not null and lease_expires_at is not null)
    or
    (status <> 'creating' and processing_token is null and lease_expires_at is null)
  ),
  constraint booking_refunds_provider_id_check check (
    razorpay_refund_id is null or length(btrim(razorpay_refund_id)) > 0
  )
);

create index booking_refunds_status_created_idx
  on public.booking_refunds (status, created_at desc);
create index booking_refunds_payment_id_idx
  on public.booking_refunds (payment_id);

alter table public.booking_refunds enable row level security;
alter table public.booking_refunds owner to postgres;
revoke all on table public.booking_refunds from public, anon, authenticated, service_role;
grant select on table public.booking_refunds to service_role;

-- Atomically reserve the only full refund for an eligible booking. Row locking
-- serializes this operation with the supplier transition from payment_verified
-- to confirming, so only one of supplier booking or pre-supplier refund wins.
create or replace function public.claim_booking_refund(
  p_booking_id uuid,
  p_admin_user_id uuid,
  p_idempotency_key text,
  p_processing_token uuid,
  p_lease_seconds integer default 120
) returns table (
  refund_id uuid,
  booking_id uuid,
  payment_id uuid,
  razorpay_payment_id text,
  amount_paise bigint,
  currency char(3),
  refund_status text,
  razorpay_refund_id text,
  failure_code text,
  failure_description text,
  idempotency_key text,
  processing_token uuid,
  lease_expires_at timestamptz,
  acquired boolean,
  request_matches boolean
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_booking public.bookings%rowtype;
  v_payment public.payments%rowtype;
  v_refund public.booking_refunds%rowtype;
  v_paid_count integer;
begin
  if p_booking_id is null or p_admin_user_id is null
     or p_processing_token is null
     or p_idempotency_key is null
     or p_idempotency_key !~ '^[A-Za-z0-9_-]{10,64}$'
     or p_lease_seconds is null or p_lease_seconds < 30 or p_lease_seconds > 600 then
    raise exception using errcode = '22023', message = 'invalid refund claim arguments';
  end if;

  if not exists (
    select 1 from public.profiles p
    where p.id = p_admin_user_id and p.role = 'admin'
  ) then
    raise exception using errcode = '42501', message = 'administrator required';
  end if;

  select b.* into v_booking
  from public.bookings b
  where b.id = p_booking_id
  for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'booking not found';
  end if;

  select r.* into v_refund
  from public.booking_refunds r
  where r.booking_id = p_booking_id;
  if found then
    if v_refund.status = 'creating'
       and v_refund.lease_expires_at <= pg_catalog.now() then
      update public.booking_refunds r
         set status = 'needs_review',
             processing_token = null,
             lease_expires_at = null,
             failure_code = 'REFUND_OUTCOME_UNCERTAIN',
             failure_description = 'Refund request lease expired; reconcile provider state manually',
             updated_at = pg_catalog.now()
       where r.id = v_refund.id
       returning r.* into v_refund;
    end if;
    return query select
      v_refund.id, v_refund.booking_id, v_refund.payment_id,
      (select p.razorpay_payment_id from public.payments p where p.id = v_refund.payment_id),
      v_refund.amount_paise, v_refund.currency, v_refund.status,
      v_refund.razorpay_refund_id, v_refund.failure_code,
      v_refund.failure_description, v_refund.idempotency_key,
      v_refund.processing_token, v_refund.lease_expires_at, false,
      v_refund.idempotency_key = p_idempotency_key;
    return;
  end if;

  if v_booking.status <> 'payment_verified'
     or v_booking.payment_status <> 'paid'
     or v_booking.supplier_booking_id is not null
     or exists (
       select 1 from public.booking_events e
       where e.booking_id = v_booking.id
         and e.status in ('confirming', 'confirmed', 'needs_review')
     ) then
    raise exception using errcode = '55000', message = 'booking is not eligible for a pre-supplier refund';
  end if;

  select pg_catalog.count(*)::integer into v_paid_count
  from public.payments p
  where p.booking_id = v_booking.id and p.status = 'paid';
  if v_paid_count <> 1 then
    raise exception using errcode = '55000', message = 'booking must have exactly one captured payment';
  end if;

  select p.* into v_payment
  from public.payments p
  where p.booking_id = v_booking.id and p.status = 'paid';
  if not found or v_payment.razorpay_payment_id is null
     or v_booking.currency <> 'INR'
     or v_payment.currency <> v_booking.currency
     or v_payment.amount <> v_booking.amount
     or v_booking.amount <= 0
     or v_booking.amount * 100 <> pg_catalog.trunc(v_booking.amount * 100)
     or v_booking.amount * 100 > 9007199254740991 then
    raise exception using errcode = '55000', message = 'captured payment does not match the booking amount';
  end if;

  insert into public.booking_refunds (
    booking_id, payment_id, initiated_by, idempotency_key, amount_paise,
    currency, processing_token, lease_expires_at
  ) values (
    v_booking.id, v_payment.id, p_admin_user_id, p_idempotency_key,
    (v_booking.amount * 100)::bigint, v_booking.currency,
    p_processing_token, pg_catalog.now() + pg_catalog.make_interval(secs => p_lease_seconds)
  ) returning * into v_refund;

  update public.bookings b
     set status = 'cancelled', payment_status = 'refund_pending', updated_at = pg_catalog.now()
   where b.id = v_booking.id
     and b.status = 'payment_verified'
     and b.payment_status = 'paid';
  if not found then
    raise exception using errcode = '40001', message = 'booking state changed';
  end if;

  insert into public.booking_events (booking_id, status, note)
  values (
    v_booking.id,
    'cancelled',
    'Pre-supplier booking cancelled and full refund claimed by administrator '
      || p_admin_user_id::text || '; refund request ' || v_refund.id::text
  );

  return query select
    v_refund.id, v_refund.booking_id, v_refund.payment_id,
    v_payment.razorpay_payment_id, v_refund.amount_paise, v_refund.currency,
    v_refund.status, v_refund.razorpay_refund_id, v_refund.failure_code,
    v_refund.failure_description, v_refund.idempotency_key,
    v_refund.processing_token, v_refund.lease_expires_at, true, true;
end;
$function$;

-- Persist a provider response only for the current, unexpired request owner.
create or replace function public.finalize_booking_refund(
  p_refund_id uuid,
  p_processing_token uuid,
  p_razorpay_refund_id text,
  p_razorpay_payment_id text,
  p_amount_paise bigint,
  p_currency char(3),
  p_provider_status text
) returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_booking_id uuid;
  v_refund public.booking_refunds%rowtype;
begin
  select r.booking_id into v_booking_id
  from public.booking_refunds r where r.id = p_refund_id;
  if not found then return false; end if;
  perform 1 from public.bookings b where b.id = v_booking_id for update;
  select r.* into v_refund from public.booking_refunds r
  where r.id = p_refund_id for update;

  if v_refund.status <> 'creating'
     or v_refund.processing_token is distinct from p_processing_token
     or v_refund.lease_expires_at <= pg_catalog.now()
     or p_razorpay_refund_id is null
     or pg_catalog.btrim(p_razorpay_refund_id) = ''
     or p_razorpay_payment_id is distinct from (
       select p.razorpay_payment_id from public.payments p where p.id = v_refund.payment_id
     )
     or p_amount_paise is distinct from v_refund.amount_paise
     or p_currency is distinct from v_refund.currency
     or p_provider_status is null
     or p_provider_status not in ('pending', 'processed', 'failed') then
    return false;
  end if;

  update public.booking_refunds r
     set razorpay_refund_id = p_razorpay_refund_id,
         status = p_provider_status,
         processing_token = null,
         lease_expires_at = null,
         failure_code = case when p_provider_status = 'failed' then 'PROVIDER_REFUND_FAILED' else null end,
         failure_description = case when p_provider_status = 'failed' then 'Razorpay reported refund failure' else null end,
         updated_at = pg_catalog.now()
   where r.id = v_refund.id;

  update public.bookings b
     set payment_status = case p_provider_status
       when 'processed' then 'refunded'
       when 'failed' then 'paid'
       else 'refund_pending'
     end,
     updated_at = pg_catalog.now()
   where b.id = v_booking_id and b.payment_status = 'refund_pending';
  return true;
end;
$function$;

-- Only a definitive provider rejection may produce failed. Transport failures,
-- timeouts, 5xx responses, and ambiguous responses use needs_review instead.
create or replace function public.reject_booking_refund(
  p_refund_id uuid,
  p_processing_token uuid,
  p_failure_code text,
  p_failure_description text
) returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_booking_id uuid;
  v_refund public.booking_refunds%rowtype;
begin
  select r.booking_id into v_booking_id
  from public.booking_refunds r where r.id = p_refund_id;
  if not found then return false; end if;
  perform 1 from public.bookings b where b.id = v_booking_id for update;
  select r.* into v_refund from public.booking_refunds r
  where r.id = p_refund_id for update;
  if v_refund.status <> 'creating'
     or v_refund.processing_token is distinct from p_processing_token
     or v_refund.lease_expires_at <= pg_catalog.now() then
    return false;
  end if;

  update public.booking_refunds r
     set status = 'failed', processing_token = null, lease_expires_at = null,
         failure_code = pg_catalog.left(coalesce(p_failure_code, 'PROVIDER_REJECTED'), 100),
         failure_description = pg_catalog.left(coalesce(p_failure_description, 'Refund request was rejected'), 500),
         updated_at = pg_catalog.now()
   where r.id = v_refund.id;
  update public.bookings b set payment_status = 'paid', updated_at = pg_catalog.now()
   where b.id = v_booking_id and b.payment_status = 'refund_pending';
  return true;
end;
$function$;

create or replace function public.mark_booking_refund_needs_review(
  p_refund_id uuid,
  p_processing_token uuid,
  p_failure_code text,
  p_failure_description text
) returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_booking_id uuid;
  v_refund public.booking_refunds%rowtype;
begin
  select r.booking_id into v_booking_id
  from public.booking_refunds r where r.id = p_refund_id;
  if not found then return false; end if;
  perform 1 from public.bookings b where b.id = v_booking_id for update;
  select r.* into v_refund from public.booking_refunds r
  where r.id = p_refund_id for update;
  if v_refund.status <> 'creating'
     or v_refund.processing_token is distinct from p_processing_token then
    return false;
  end if;
  update public.booking_refunds r
     set status = 'needs_review', processing_token = null, lease_expires_at = null,
         failure_code = pg_catalog.left(coalesce(p_failure_code, 'REFUND_OUTCOME_UNCERTAIN'), 100),
         failure_description = pg_catalog.left(coalesce(p_failure_description, 'Provider outcome requires manual review'), 500),
         updated_at = pg_catalog.now()
   where r.id = v_refund.id;
  return true;
end;
$function$;

-- Apply only an exact refund-ID/payment/amount/currency match. Processed is
-- terminal; a late failed event cannot downgrade it. A later processed event
-- can correct an earlier failed event without creating another refund.
create or replace function public.apply_booking_refund_webhook(
  p_razorpay_refund_id text,
  p_razorpay_payment_id text,
  p_amount_paise bigint,
  p_currency char(3),
  p_provider_status text
) returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_refund_id uuid;
  v_booking_id uuid;
  v_refund public.booking_refunds%rowtype;
begin
  select r.id, r.booking_id into v_refund_id, v_booking_id
  from public.booking_refunds r
  where r.razorpay_refund_id = p_razorpay_refund_id;
  if not found then return false; end if;
  perform 1 from public.bookings b where b.id = v_booking_id for update;
  select r.* into v_refund from public.booking_refunds r
  where r.id = v_refund_id for update;

  if p_razorpay_payment_id is distinct from (
       select p.razorpay_payment_id from public.payments p where p.id = v_refund.payment_id
     )
     or p_amount_paise is distinct from v_refund.amount_paise
     or p_currency is distinct from v_refund.currency
     or p_provider_status is null
     or p_provider_status not in ('processed', 'failed') then
    return false;
  end if;

  if v_refund.status = 'processed' then
    return true;
  end if;

  update public.booking_refunds r
     set status = p_provider_status,
         processing_token = null,
         lease_expires_at = null,
         failure_code = case when p_provider_status = 'failed' then 'PROVIDER_REFUND_FAILED' else null end,
         failure_description = case when p_provider_status = 'failed' then coalesce(r.failure_description, 'Razorpay reported refund failure') else null end,
         updated_at = pg_catalog.now()
   where r.id = v_refund.id;
  update public.bookings b
     set payment_status = case p_provider_status when 'processed' then 'refunded' else 'paid' end,
         updated_at = pg_catalog.now()
   where b.id = v_booking_id and b.payment_status in ('refund_pending', 'paid', 'refunded');
  return true;
end;
$function$;

alter function public.claim_booking_refund(uuid, uuid, text, uuid, integer) owner to postgres;
alter function public.finalize_booking_refund(uuid, uuid, text, text, bigint, char, text) owner to postgres;
alter function public.reject_booking_refund(uuid, uuid, text, text) owner to postgres;
alter function public.mark_booking_refund_needs_review(uuid, uuid, text, text) owner to postgres;
alter function public.apply_booking_refund_webhook(text, text, bigint, char, text) owner to postgres;

revoke all on function public.claim_booking_refund(uuid, uuid, text, uuid, integer) from public, anon, authenticated;
revoke all on function public.finalize_booking_refund(uuid, uuid, text, text, bigint, char, text) from public, anon, authenticated;
revoke all on function public.reject_booking_refund(uuid, uuid, text, text) from public, anon, authenticated;
revoke all on function public.mark_booking_refund_needs_review(uuid, uuid, text, text) from public, anon, authenticated;
revoke all on function public.apply_booking_refund_webhook(text, text, bigint, char, text) from public, anon, authenticated;

grant execute on function public.claim_booking_refund(uuid, uuid, text, uuid, integer) to service_role;
grant execute on function public.finalize_booking_refund(uuid, uuid, text, text, bigint, char, text) to service_role;
grant execute on function public.reject_booking_refund(uuid, uuid, text, text) to service_role;
grant execute on function public.mark_booking_refund_needs_review(uuid, uuid, text, text) to service_role;
grant execute on function public.apply_booking_refund_webhook(text, text, bigint, char, text) to service_role;

comment on table public.booking_refunds is
  'One full Razorpay refund request per booking/payment. Uncertain outcomes require manual provider reconciliation; no automatic provider retry.';
