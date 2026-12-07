-- Phase 11: durable per-booking Razorpay order claim.
--
-- Apply after phase10_payments_canonical.sql. No booking status, payment status,
-- booking lifecycle, confirm_booking_payment, or transition_booking definition
-- is changed here.
--
-- This migration deliberately performs NO payment-to-claim backfill. The
-- payments schema has no unique constraint on booking_id, so multiple rows per
-- booking are permitted; current deployed row cardinality was not queried.
-- First claim acquisition inspects existing local payment rows and quarantines
-- any booking with one or more such rows as needs_review. Thus a legacy order is
-- never surfaced to checkout without provider and amount/currency reconciliation.
--
-- Receipt is the immutable bookings.reference (current app format SL-<UUID>,
-- 39 characters). The code must look up this same receipt before creating an
-- order and after any timeout. It must never create a different receipt for the
-- same booking. An inconclusive lookup stays blocked and eventually needs_review.

create table if not exists public.payment_order_claims (
  booking_id uuid not null,
  receipt text not null,
  amount numeric(12,2) not null,
  currency varchar(3) not null,
  claim_status text not null,
  razorpay_order_id text,
  lease_token uuid,
  lease_expires_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payment_order_claims_pkey primary key (booking_id),
  constraint payment_order_claims_booking_id_fkey
    foreign key (booking_id) references public.bookings(id) on delete restrict,
  constraint payment_order_claims_receipt_key unique (receipt),
  constraint payment_order_claims_order_id_key unique (razorpay_order_id),
  constraint payment_order_claims_receipt_check
    check (receipt ~ '^[ -~]{1,40}$'),
  constraint payment_order_claims_amount_check check (amount > 0),
  constraint payment_order_claims_currency_check check (currency = 'INR'),
  constraint payment_order_claims_status_check
    check (claim_status in ('creating', 'ready', 'rejected', 'needs_review')),
  constraint payment_order_claims_lease_check
    check ((claim_status = 'creating' and lease_token is not null and lease_expires_at is not null)
        or (claim_status <> 'creating' and lease_token is null and lease_expires_at is null)),
  constraint payment_order_claims_order_check
    check ((claim_status = 'ready' and razorpay_order_id is not null)
        or (claim_status in ('creating', 'rejected') and razorpay_order_id is null)
        or claim_status = 'needs_review')
);

alter table public.payment_order_claims enable row level security;
revoke all on table public.payment_order_claims from public, anon, authenticated, service_role;
-- RPC-only: even service_role has no direct table privileges. Functions below
-- are postgres-owned SECURITY DEFINER entrypoints granted only to service_role.

create or replace function public.claim_payment_order(
  p_booking_id uuid,
  p_user_id uuid,
  p_lease_token uuid,
  p_lease_seconds integer default 120
)
returns table (
  acquired boolean,
  recovery boolean,
  claim_status text,
  receipt text,
  amount numeric,
  currency varchar,
  razorpay_order_id text,
  lease_token uuid,
  lease_expires_at timestamptz
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_booking public.bookings%rowtype;
  v_claim public.payment_order_claims%rowtype;
  v_inserted integer := 0;
  v_payment_count bigint;
  v_existing_order_id text;
begin
  if p_lease_token is null or p_lease_seconds is null
     or p_lease_seconds < 15 or p_lease_seconds > 300 then
    raise exception 'invalid payment-order lease parameters' using errcode = '22023';
  end if;

  -- Booking lock serializes first-time claims for the same booking.
  select b.* into v_booking
  from public.bookings b
  where b.id = p_booking_id and b.user_id = p_user_id
  for update;
  if not found then
    raise exception 'booking not found' using errcode = 'P0002';
  end if;
  if v_booking.status <> 'pending_payment'
     or v_booking.payment_status <> 'unpaid'
     or (v_booking.expires_at is not null and v_booking.expires_at <= now()) then
    raise exception 'booking is not eligible for payment order creation' using errcode = 'P0001';
  end if;
  -- Keep the NUMERIC(12,2) storage boundary explicit before a claim/provider call.
  if v_booking.amount is null or v_booking.amount <= 0
     or v_booking.amount > 9999999999.99
     or v_booking.amount <> round(v_booking.amount, 2)
     or v_booking.currency <> 'INR' then
    raise exception 'booking amount or currency is invalid for NUMERIC(12,2)' using errcode = '22023';
  end if;
  if v_booking.reference !~ '^[ -~]{1,40}$' then
    raise exception 'booking reference is not a valid stable Razorpay receipt' using errcode = '22023';
  end if;

  select c.* into v_claim
  from public.payment_order_claims c
  where c.booking_id = p_booking_id
  for update;

  if found then
    if v_claim.receipt <> v_booking.reference
       or v_claim.amount <> v_booking.amount
       or v_claim.currency <> v_booking.currency then
      raise exception 'payment-order claim snapshot differs from booking' using errcode = 'P0001';
    end if;

    if v_claim.claim_status = 'rejected' then
      -- Recheck local state before reusing the stable receipt; legacy writers
      -- may have recorded a payment after rejection was classified.
      select count(*) into v_payment_count
      from public.payments p where p.booking_id = p_booking_id;
      if v_payment_count > 0 then
        if v_payment_count = 1 then
          select p.razorpay_order_id into v_existing_order_id
          from public.payments p where p.booking_id = p_booking_id;
        end if;
        update public.payment_order_claims c
           set claim_status = 'needs_review', razorpay_order_id = v_existing_order_id,
               lease_token = null, lease_expires_at = null,
               last_error = 'A payment row appeared after rejection; provider reconciliation required',
               updated_at = now()
         where c.booking_id = p_booking_id returning c.* into v_claim;
        return query select false, false, v_claim.claim_status, v_claim.receipt,
          v_claim.amount, v_claim.currency, v_claim.razorpay_order_id,
          v_claim.lease_token, v_claim.lease_expires_at;
        return;
      end if;
      -- Retry only after a definitive rejection and a receipt lookup found no
      -- provider order. An uncertain timeout must remain needs_review.
      update public.payment_order_claims c
         set claim_status = 'creating', lease_token = p_lease_token,
             lease_expires_at = now() + (p_lease_seconds * interval '1 second'),
             last_error = null, updated_at = now()
       where c.booking_id = p_booking_id
       returning c.* into v_claim;
      return query select true, false, v_claim.claim_status, v_claim.receipt,
        v_claim.amount, v_claim.currency, v_claim.razorpay_order_id,
        v_claim.lease_token, v_claim.lease_expires_at;
      return;
    end if;

    if v_claim.claim_status = 'creating'
       and v_claim.lease_expires_at <= now() then
      update public.payment_order_claims c
         set claim_status = 'needs_review',
             lease_token = null,
             lease_expires_at = null,
             last_error = 'Creating lease expired; provider outcome requires manual reconciliation',
             updated_at = now()
       where c.booking_id = p_booking_id
       returning c.* into v_claim;
      return query select false, false, v_claim.claim_status, v_claim.receipt,
        v_claim.amount, v_claim.currency, v_claim.razorpay_order_id,
        v_claim.lease_token, v_claim.lease_expires_at;
      return;
    end if;

    return query select false, false, v_claim.claim_status, v_claim.receipt,
      v_claim.amount, v_claim.currency, v_claim.razorpay_order_id,
      v_claim.lease_token, v_claim.lease_expires_at;
    return;
  end if;

  -- Legacy payments without a claim may refer to an order already exposed to a
  -- customer. Never return it as ready; require provider-side reconciliation.
  select count(*) into v_payment_count
  from public.payments p where p.booking_id = p_booking_id;
  if v_payment_count > 0 then
    if v_payment_count = 1 then
      select p.razorpay_order_id into v_existing_order_id
      from public.payments p where p.booking_id = p_booking_id;
    end if;
    insert into public.payment_order_claims (
      booking_id, receipt, amount, currency, claim_status,
      razorpay_order_id, last_error
    ) values (
      v_booking.id, v_booking.reference, v_booking.amount, v_booking.currency,
      'needs_review', v_existing_order_id,
      case when v_payment_count = 1
        then 'Existing payment row requires provider reconciliation before reuse'
        else 'Multiple payment rows exist for this booking; manual reconciliation required'
      end
    ) returning * into v_claim;
    return query select false, false, v_claim.claim_status, v_claim.receipt,
      v_claim.amount, v_claim.currency, v_claim.razorpay_order_id,
      v_claim.lease_token, v_claim.lease_expires_at;
    return;
  end if;

  insert into public.payment_order_claims (
    booking_id, receipt, amount, currency, claim_status, lease_token, lease_expires_at
  ) values (
    v_booking.id, v_booking.reference, v_booking.amount, v_booking.currency,
    'creating', p_lease_token, now() + (p_lease_seconds * interval '1 second')
  ) on conflict (booking_id) do nothing;
  get diagnostics v_inserted = row_count;

  select c.* into v_claim
  from public.payment_order_claims c
  where c.booking_id = p_booking_id
  for update;
  if v_inserted = 0 then
    return query select false, false, v_claim.claim_status, v_claim.receipt,
      v_claim.amount, v_claim.currency, v_claim.razorpay_order_id,
      v_claim.lease_token, v_claim.lease_expires_at;
    return;
  end if;
  return query select true, false, v_claim.claim_status, v_claim.receipt,
    v_claim.amount, v_claim.currency, v_claim.razorpay_order_id,
    v_claim.lease_token, v_claim.lease_expires_at;
end;
$function$;

-- Remove the prior overload so it cannot remain callable with a lease token.
drop function if exists public.recover_payment_order_claim(uuid, uuid, integer);

create or replace function public.recover_payment_order_claim(
  p_booking_id uuid
)
returns table (
  acquired boolean,
  claim_status text,
  receipt text,
  amount numeric,
  currency varchar,
  razorpay_order_id text,
  lease_expires_at timestamptz
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_claim public.payment_order_claims%rowtype;
begin
  select c.* into v_claim
  from public.payment_order_claims c
  where c.booking_id = p_booking_id
  for update;
  if not found then
    raise exception 'payment-order claim not found' using errcode = 'P0002';
  end if;
  if v_claim.claim_status <> 'creating' then
    return query select false, v_claim.claim_status, v_claim.receipt,
      v_claim.amount, v_claim.currency, v_claim.razorpay_order_id,
      v_claim.lease_expires_at;
    return;
  end if;

  if v_claim.lease_expires_at <= now() then
    update public.payment_order_claims c
       set claim_status = 'needs_review', lease_token = null,
           lease_expires_at = null,
           last_error = 'Creating lease expired; provider outcome requires manual reconciliation',
           updated_at = now()
     where c.booking_id = p_booking_id
     returning c.* into v_claim;
    return query select false, v_claim.claim_status, v_claim.receipt,
      v_claim.amount, v_claim.currency, v_claim.razorpay_order_id,
      v_claim.lease_expires_at;
    return;
  end if;

  return query select false, v_claim.claim_status, v_claim.receipt,
    v_claim.amount, v_claim.currency, v_claim.razorpay_order_id,
    v_claim.lease_expires_at;
  return;
end;
$function$;

create or replace function public.renew_payment_order_claim(
  p_booking_id uuid,
  p_lease_token uuid,
  p_lease_seconds integer default 120
)
returns timestamptz
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_expires_at timestamptz;
begin
  if p_lease_seconds is null or p_lease_seconds < 15 or p_lease_seconds > 300 then
    raise exception 'invalid payment-order lease duration' using errcode = '22023';
  end if;
  update public.payment_order_claims c
     set lease_expires_at = now() + (p_lease_seconds * interval '1 second'),
         updated_at = now()
   where c.booking_id = p_booking_id
     and c.claim_status = 'creating'
     and c.lease_token = p_lease_token
     and c.lease_expires_at > now()
  returning c.lease_expires_at into v_expires_at;
  if not found then
    raise exception 'claim lease expired or fencing token changed' using errcode = '40001';
  end if;
  return v_expires_at;
end;
$function$;

create or replace function public.finalize_payment_order_claim(
  p_booking_id uuid,
  p_user_id uuid,
  p_lease_token uuid,
  p_razorpay_order_id text,
  p_receipt text,
  p_amount_paise bigint,
  p_currency varchar,
  p_provider_status text
)
returns public.payment_order_claims
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_booking public.bookings%rowtype;
  v_claim public.payment_order_claims%rowtype;
  v_payment public.payments%rowtype;
  v_payment_count bigint;
  v_is_payable boolean;
begin
  -- Lock order is booking then claim, matching acquisition. It also ensures
  -- eligibility/expiry does not change during this database transaction.
  select b.* into v_booking
  from public.bookings b
  where b.id = p_booking_id and b.user_id = p_user_id
  for update;
  if not found then
    raise exception 'booking not found' using errcode = 'P0002';
  end if;
  select c.* into v_claim
  from public.payment_order_claims c
  where c.booking_id = p_booking_id
  for update;
  if not found then
    raise exception 'payment-order claim not found' using errcode = 'P0002';
  end if;

  if v_claim.claim_status = 'ready'
     and v_claim.razorpay_order_id = p_razorpay_order_id
     and v_claim.receipt = p_receipt
     and p_amount_paise = round(v_claim.amount * 100)::bigint
     and p_currency = v_claim.currency
     and p_provider_status = 'paid' then
    update public.payment_order_claims c
       set claim_status = 'needs_review', last_error =
             'Provider order is paid; reconcile captured payment through existing verification flow',
           updated_at = now()
     where c.booking_id = p_booking_id returning c.* into v_claim;
    return v_claim;
  end if;
  if v_claim.claim_status in ('ready', 'needs_review')
     and v_claim.razorpay_order_id = p_razorpay_order_id
     and v_claim.receipt = p_receipt
     and p_amount_paise = round(v_claim.amount * 100)::bigint
     and p_currency = v_claim.currency
     and p_provider_status in ('created', 'attempted', 'paid') then
    return v_claim; -- response-loss retry for this exact already-recorded order
  end if;
  if v_claim.claim_status <> 'creating'
     or v_claim.lease_token is distinct from p_lease_token
     or v_claim.lease_expires_at <= now() then
    raise exception 'payment-order claim expired or fencing token mismatch' using errcode = '40001';
  end if;
  if p_razorpay_order_id is null or p_razorpay_order_id = ''
     or p_receipt is distinct from v_claim.receipt
     or p_amount_paise is distinct from round(v_claim.amount * 100)::bigint
     or p_currency is distinct from v_claim.currency
     or p_provider_status is null
     or p_provider_status not in ('created', 'attempted', 'paid') then
    raise exception 'provider order does not match claim snapshot or supported status' using errcode = '22023';
  end if;

  v_is_payable := v_booking.status = 'pending_payment'
    and v_booking.payment_status = 'unpaid'
    and (v_booking.expires_at is null or v_booking.expires_at > now())
    and v_booking.amount = v_claim.amount
    and v_booking.amount = round(v_booking.amount, 2)
    and v_booking.amount <= 9999999999.99
    and v_booking.currency = v_claim.currency
    and v_booking.reference = v_claim.receipt;

  select count(*) into v_payment_count
  from public.payments p where p.booking_id = p_booking_id;
  if v_payment_count = 1 then
    select p.* into v_payment
    from public.payments p where p.booking_id = p_booking_id;
  end if;

  if v_payment_count > 1 then
    update public.payment_order_claims c
       set claim_status = 'needs_review', razorpay_order_id = p_razorpay_order_id,
           lease_token = null, lease_expires_at = null,
           last_error = 'Multiple payment rows exist for this booking; provider order requires manual reconciliation',
           updated_at = now()
     where c.booking_id = p_booking_id returning c.* into v_claim;
    return v_claim;
  end if;

  if v_payment_count = 1 and (
       v_payment.razorpay_order_id <> p_razorpay_order_id
       or v_payment.amount <> v_claim.amount
       or v_payment.currency <> v_claim.currency
       or v_payment.status <> 'created'
  ) then
    update public.payment_order_claims c
       set claim_status = 'needs_review', razorpay_order_id = p_razorpay_order_id,
           lease_token = null, lease_expires_at = null,
           last_error = 'Existing payment row does not match provider order; manual reconciliation required',
           updated_at = now()
     where c.booking_id = p_booking_id returning c.* into v_claim;
    return v_claim;
  end if;

  if v_payment_count = 0 then
    insert into public.payments (booking_id, razorpay_order_id, amount, currency, status)
    values (p_booking_id, p_razorpay_order_id, v_claim.amount, v_claim.currency, 'created');
  end if;

  if not v_is_payable or p_provider_status = 'paid' then
    update public.payment_order_claims c
       set claim_status = 'needs_review', razorpay_order_id = p_razorpay_order_id,
           lease_token = null, lease_expires_at = null,
           last_error = case when p_provider_status = 'paid'
             then 'Provider order is paid; reconcile captured payment through existing verification flow'
             else 'Booking became ineligible or expired during provider order creation'
           end,
           updated_at = now()
     where c.booking_id = p_booking_id returning c.* into v_claim;
    return v_claim;
  end if;

  update public.payment_order_claims c
     set claim_status = 'ready', razorpay_order_id = p_razorpay_order_id,
         lease_token = null, lease_expires_at = null, last_error = null,
         updated_at = now()
   where c.booking_id = p_booking_id returning c.* into v_claim;
  return v_claim;
end;
$function$;

-- A stored ready claim is only a persisted association; it is not proof that
-- Razorpay still reports a payable order. The server must first fetch the
-- provider order by ID and pass that fresh response here before returning it to
-- Checkout. This function returns false for paid/review/failed local states.
create or replace function public.validate_payment_order_for_checkout(
  p_booking_id uuid,
  p_user_id uuid,
  p_razorpay_order_id text,
  p_receipt text,
  p_amount_paise bigint,
  p_currency varchar,
  p_provider_status text
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_booking public.bookings%rowtype;
  v_claim public.payment_order_claims%rowtype;
  v_payment public.payments%rowtype;
begin
  if p_provider_status is null or p_provider_status not in ('created', 'attempted')
     or p_razorpay_order_id is null or p_receipt is null
     or p_amount_paise is null or p_currency is null then
    return false;
  end if;

  select b.* into v_booking
  from public.bookings b
  where b.id = p_booking_id and b.user_id = p_user_id;
  if not found
     or v_booking.status <> 'pending_payment'
     or v_booking.payment_status <> 'unpaid'
     or (v_booking.expires_at is not null and v_booking.expires_at <= now())
     or v_booking.amount is null or v_booking.amount <= 0
     or v_booking.amount > 9999999999.99
     or v_booking.amount <> round(v_booking.amount, 2)
     or v_booking.currency <> 'INR' then
    return false;
  end if;

  select c.* into v_claim
  from public.payment_order_claims c
  where c.booking_id = p_booking_id;
  if not found
     or v_claim.claim_status <> 'ready'
     or v_claim.razorpay_order_id is distinct from p_razorpay_order_id
     or v_claim.receipt is distinct from p_receipt
     or v_claim.receipt is distinct from v_booking.reference
     or v_claim.amount <> v_booking.amount
     or v_claim.currency <> v_booking.currency
     or p_amount_paise <> round(v_claim.amount * 100)::bigint
     or p_currency <> v_claim.currency then
    return false;
  end if;

  select p.* into v_payment
  from public.payments p
  where p.razorpay_order_id = p_razorpay_order_id;
  if not found
     or v_payment.booking_id <> p_booking_id
     or v_payment.amount <> v_claim.amount
     or v_payment.currency <> v_claim.currency
     or v_payment.status not in ('created', 'attempted') then
    return false;
  end if;

  return true;
end;
$function$;
create or replace function public.release_payment_order_claim_after_rejection(
  p_booking_id uuid,
  p_lease_token uuid,
  p_lookup_receipt text,
  p_lookup_completed boolean,
  p_provider_order_count integer,
  p_reason text
)
returns public.payment_order_claims
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_booking public.bookings%rowtype;
  v_claim public.payment_order_claims%rowtype;
  v_payment_count bigint;
begin
  -- Lock order matches acquisition/finalization: booking, then claim.
  select b.* into v_booking
  from public.bookings b where b.id = p_booking_id for update;
  if not found then
    raise exception 'booking not found' using errcode = 'P0002';
  end if;
  select c.* into v_claim
  from public.payment_order_claims c where c.booking_id = p_booking_id for update;
  if not found then
    raise exception 'payment-order claim not found' using errcode = 'P0002';
  end if;
  if p_lookup_completed is distinct from true
     or p_lookup_receipt is distinct from v_claim.receipt
     or p_provider_order_count is distinct from 0 then
    raise exception 'claim cannot be rejected while receipt lookup is incomplete or inconclusive' using errcode = 'P0001';
  end if;
  if v_claim.claim_status <> 'creating'
     or v_claim.lease_token is distinct from p_lease_token
     or v_claim.lease_expires_at <= now() then
    raise exception 'claim lease expired or fencing token changed' using errcode = '40001';
  end if;
  select count(*) into v_payment_count
  from public.payments p where p.booking_id = p_booking_id;
  if v_payment_count <> 0 then
    raise exception 'cannot reject claim while a payment row exists' using errcode = 'P0001';
  end if;

  update public.payment_order_claims c
     set claim_status = 'rejected', lease_token = null, lease_expires_at = null,
         last_error = left(coalesce(p_reason, 'Definitive rejection and exact receipt lookup found no order'), 500),
         updated_at = now()
   where c.booking_id = p_booking_id
  returning c.* into v_claim;
  return v_claim;
end;
$function$;

create or replace function public.mark_payment_order_claim_needs_review(
  p_booking_id uuid,
  p_lease_token uuid,
  p_reason text,
  p_razorpay_order_id text default null
)
returns public.payment_order_claims
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_claim public.payment_order_claims%rowtype;
begin
  update public.payment_order_claims c
     set claim_status = 'needs_review',
         razorpay_order_id = p_razorpay_order_id,
         lease_token = null, lease_expires_at = null,
         last_error = left(coalesce(p_reason, 'Uncertain Razorpay order outcome'), 500),
         updated_at = now()
   where c.booking_id = p_booking_id
     and c.claim_status = 'creating'
     and c.lease_token = p_lease_token
     and c.lease_expires_at > now()
  returning c.* into v_claim;
  if not found then
    raise exception 'claim fencing token mismatch' using errcode = '40001';
  end if;
  return v_claim;
end;
$function$;

alter function public.claim_payment_order(uuid, uuid, uuid, integer) owner to postgres;
alter function public.recover_payment_order_claim(uuid) owner to postgres;
alter function public.renew_payment_order_claim(uuid, uuid, integer) owner to postgres;
alter function public.finalize_payment_order_claim(uuid, uuid, uuid, text, text, bigint, varchar, text) owner to postgres;
alter function public.validate_payment_order_for_checkout(uuid, uuid, text, text, bigint, varchar, text) owner to postgres;
alter function public.release_payment_order_claim_after_rejection(uuid, uuid, text, boolean, integer, text) owner to postgres;
alter function public.mark_payment_order_claim_needs_review(uuid, uuid, text, text) owner to postgres;

revoke all on function public.claim_payment_order(uuid, uuid, uuid, integer) from public, anon, authenticated;
revoke all on function public.recover_payment_order_claim(uuid) from public, anon, authenticated;
revoke all on function public.renew_payment_order_claim(uuid, uuid, integer) from public, anon, authenticated;
revoke all on function public.finalize_payment_order_claim(uuid, uuid, uuid, text, text, bigint, varchar, text) from public, anon, authenticated;
revoke all on function public.validate_payment_order_for_checkout(uuid, uuid, text, text, bigint, varchar, text) from public, anon, authenticated;
revoke all on function public.release_payment_order_claim_after_rejection(uuid, uuid, text, boolean, integer, text) from public, anon, authenticated;
revoke all on function public.mark_payment_order_claim_needs_review(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.claim_payment_order(uuid, uuid, uuid, integer) to service_role;
grant execute on function public.recover_payment_order_claim(uuid) to service_role;
grant execute on function public.renew_payment_order_claim(uuid, uuid, integer) to service_role;
grant execute on function public.finalize_payment_order_claim(uuid, uuid, uuid, text, text, bigint, varchar, text) to service_role;
grant execute on function public.validate_payment_order_for_checkout(uuid, uuid, text, text, bigint, varchar, text) to service_role;
grant execute on function public.release_payment_order_claim_after_rejection(uuid, uuid, text, boolean, integer, text) to service_role;
grant execute on function public.mark_payment_order_claim_needs_review(uuid, uuid, text, text) to service_role;

-- Operational contract for the application and operators:
-- * Renew before expiry during long requests. Renewal requires the current token
--   and an unexpired lease. Neither claim_payment_order nor
--   recover_payment_order_claim re-leases an expired creating claim; each moves
--   it to needs_review and clears the lease. It requires manual provider
--   reconciliation and does not authorize another create-order request. A
--   possible in-flight request stays blocked.
-- * A ready claim alone never authorizes Checkout. Fetch the order from Razorpay
--   and require validate_payment_order_for_checkout(...) = true immediately
--   before returning it. Paid, missing, mismatched, expired, and needs_review
--   orders cannot pass that validator.
-- * Lookup by the stable receipt before creating and after timeout. Reuse only
--   one provider order with matching receipt/amount/currency and created or
--   attempted status. A paid provider order becomes needs_review; do not set the
--   local payment to paid here or bypass confirm_booking_payment.
-- * A confirmed provider rejection is retryable only after the release RPC
--   verifies a completed lookup for the exact stored receipt with zero matches.
--   The trusted server must establish a definitive provider rejection and
--   exhaust an exact-receipt lookup before invoking release. The RPC's boolean
--   and count arguments are caller assertions, not proof verified by SQL. Never
--   invoke it after timeout, network error, incomplete lookup, uncertain result,
--   or while a provider request may still be in flight.
--   Timeouts, lookup errors, duplicate-receipt errors, nonzero results, and
--   ambiguous outcomes fail closed and remain blocked for review. The lookup
--   must exhaust the exact-receipt result set; errors or truncated results do
--   not establish that zero orders exist.
-- * needs_review is a hard block. A privileged operator must inspect the exact
--   receipt in the correct Razorpay account, compare all order/payment rows,
--   booking amount/currency/expiry and provider status, then resolve atomically.
--   Only a single matching created/attempted order with an eligible booking may
--   be moved to ready and exposed to checkout. A paid order must use the normal
--   captured-payment verification and existing confirm_booking_payment flow.
--   If no order is proven after a confirmed rejection, use the same stable
--   receipt; never delete the claim or mint a replacement receipt.
-- * Manual resolution uses a postgres-owned maintenance transaction because
--   service_role has no direct claim-table access and no generic resolve RPC is
--   exposed. Preserve needs_review when evidence is ambiguous.
--
-- Rollback: disable the application claim path and revoke RPC execution first.
-- Retain claims while any order outcome is unresolved; dropping the table would
-- erase the fence and could permit duplicate provider orders.
