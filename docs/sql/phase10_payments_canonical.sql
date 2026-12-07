-- Phase 10: canonical payments schema baseline / reconciliation.
--
-- Fresh database: creates the verified payments table and its constraints.
-- Existing database: CREATE TABLE IF NOT EXISTS preserves every row; catalog
-- guards below abort on schema drift. This file never drops/recreates payments,
-- deletes data, or replaces confirm_booking_payment.
--
-- RLS is enabled. The supplied deployed-schema verification did not include
-- policy definitions or exact ACL grants. Therefore this draft deliberately
-- does not add/drop policies or issue GRANT/REVOKE statements. Capture and add
-- the exact deployed ACL as a separate reviewed block before treating this as
-- a complete security snapshot. Proposed least privilege is documented below.

create table if not exists public.payments (
  id uuid not null default gen_random_uuid(),
  booking_id uuid not null,
  razorpay_order_id text not null,
  razorpay_payment_id text,
  amount numeric(12,2) not null,
  currency varchar(3) not null,
  status text not null default 'created',
  method text,
  verified_via text,
  verified_at timestamptz,
  failure_code text,
  failure_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payments_pkey primary key (id),
  constraint payments_booking_id_fkey
    foreign key (booking_id) references public.bookings(id) on delete restrict,
  constraint payments_amount_check check (amount > 0),
  constraint payments_status_check
    check (status in ('created', 'attempted', 'paid', 'failed')),
  constraint payments_razorpay_order_id_key unique (razorpay_order_id),
  constraint payments_razorpay_payment_id_key unique (razorpay_payment_id)
);

-- Verify exact deployed column types, nullability, precision, length, and
-- defaults. Any mismatch aborts instead of guessing a repair.
do $phase10_columns$
begin
  if (select count(*) from information_schema.columns
      where table_schema = 'public' and table_name = 'payments') <> 14 then
    raise exception 'payments schema drift: expected exactly 14 columns';
  end if;

  if exists (
    select 1
    from (values
      ('id', 'uuid', 'NO', null::integer, null::integer, 'gen_random_uuid()'),
      ('booking_id', 'uuid', 'NO', null::integer, null::integer, null::text),
      ('razorpay_order_id', 'text', 'NO', null::integer, null::integer, null::text),
      ('razorpay_payment_id', 'text', 'YES', null::integer, null::integer, null::text),
      ('amount', 'numeric', 'NO', null::integer, 12, null::text),
      ('currency', 'character varying', 'NO', 3, null::integer, null::text),
      ('status', 'text', 'NO', null::integer, null::integer, '''created''::text'),
      ('method', 'text', 'YES', null::integer, null::integer, null::text),
      ('verified_via', 'text', 'YES', null::integer, null::integer, null::text),
      ('verified_at', 'timestamp with time zone', 'YES', null::integer, null::integer, null::text),
      ('failure_code', 'text', 'YES', null::integer, null::integer, null::text),
      ('failure_description', 'text', 'YES', null::integer, null::integer, null::text),
      ('created_at', 'timestamp with time zone', 'NO', null::integer, null::integer, 'now()'),
      ('updated_at', 'timestamp with time zone', 'NO', null::integer, null::integer, 'now()')
    ) as expected(column_name, data_type, is_nullable, character_maximum_length,
                  numeric_precision, column_default)
    left join information_schema.columns actual
      on actual.table_schema = 'public'
     and actual.table_name = 'payments'
     and actual.column_name = expected.column_name
    where actual.column_name is null
       or actual.data_type <> expected.data_type
       or actual.is_nullable <> expected.is_nullable
       or actual.character_maximum_length is distinct from expected.character_maximum_length
       or (expected.numeric_precision is not null
           and (actual.numeric_precision <> expected.numeric_precision
             or actual.numeric_scale <> 2))
       or actual.column_default is distinct from expected.column_default
  ) then
    raise exception 'payments column definition drift (type/nullability/default/precision/length)';
  end if;
  end;
$phase10_columns$;

-- Verify constraint kind and normalized definition, not merely object names.
do $phase10_constraints$
declare
  v_definition text;
  v_constraint_total integer;
begin
  if (select count(*) from pg_catalog.pg_constraint c
      where c.conrelid = 'public.payments'::regclass
        and c.conname in (
          'payments_pkey', 'payments_booking_id_fkey', 'payments_amount_check',
          'payments_status_check', 'payments_razorpay_order_id_key',
          'payments_razorpay_payment_id_key'
        )) <> 6 then
    raise exception 'payments constraint drift: a verified named constraint is missing';
  end if;

  if not exists (select 1 from pg_catalog.pg_constraint c
      where c.conrelid = 'public.payments'::regclass
        and c.conname = 'payments_pkey' and c.contype = 'p'
        and pg_catalog.pg_get_constraintdef(c.oid) = 'PRIMARY KEY (id)') then
    raise exception 'payments_pkey definition mismatch';
  end if;

  if not exists (select 1 from pg_catalog.pg_constraint c
      where c.conrelid = 'public.payments'::regclass
        and c.conname = 'payments_booking_id_fkey' and c.contype = 'f'
        and c.confrelid = 'public.bookings'::regclass and c.confdeltype = 'r'
        and pg_catalog.pg_get_constraintdef(c.oid) =
          'FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE RESTRICT') then
    raise exception 'payments_booking_id_fkey definition mismatch';
  end if;

  select pg_catalog.regexp_replace(pg_catalog.lower(pg_catalog.pg_get_constraintdef(c.oid)),
                                   '[[:space:]()]', '', 'g')
    into v_definition
  from pg_catalog.pg_constraint c
  where c.conrelid = 'public.payments'::regclass and c.conname = 'payments_amount_check'
    and c.contype = 'c';
  if v_definition is distinct from 'checkamount>0::numeric' then
    raise exception 'payments_amount_check definition mismatch';
  end if;

  select pg_catalog.regexp_replace(pg_catalog.lower(pg_catalog.pg_get_constraintdef(c.oid)),
                                   '[[:space:]()]', '', 'g')
    into v_definition
  from pg_catalog.pg_constraint c
  where c.conrelid = 'public.payments'::regclass and c.conname = 'payments_status_check'
    and c.contype = 'c';
  if v_definition is distinct from
       'checkstatus=anyarray[''created''::text,''attempted''::text,''paid''::text,''failed''::text]' then
    raise exception 'payments_status_check definition mismatch';
  end if;

  if not exists (select 1 from pg_catalog.pg_constraint c
      where c.conrelid = 'public.payments'::regclass
        and c.conname = 'payments_razorpay_order_id_key' and c.contype = 'u'
        and pg_catalog.pg_get_constraintdef(c.oid) = 'UNIQUE (razorpay_order_id)') then
    raise exception 'payments_razorpay_order_id_key definition mismatch';
  end if;
  if not exists (select 1 from pg_catalog.pg_constraint c
      where c.conrelid = 'public.payments'::regclass
        and c.conname = 'payments_razorpay_payment_id_key' and c.contype = 'u'
        and pg_catalog.pg_get_constraintdef(c.oid) = 'UNIQUE (razorpay_payment_id)') then
    raise exception 'payments_razorpay_payment_id_key definition mismatch';
  end if;
  select count(*) into v_constraint_total
  from pg_catalog.pg_constraint c
  where c.conrelid = 'public.payments'::regclass
    and c.contype in ('p', 'f', 'c', 'u');
  if v_constraint_total <> 6 then
    raise exception 'payments has unverified additional or missing constraints';
  end if;
  end;
$phase10_constraints$;

create index if not exists payments_booking_status_idx
  on public.payments (booking_id, status, created_at desc);

-- Verify exact index key ordering, DESC direction, and non-uniqueness.
do $phase10_index$
declare
  v_definition text;
  v_index_count integer;
begin
  select pg_catalog.regexp_replace(pg_catalog.lower(pg_catalog.pg_get_indexdef(
           'public.payments_booking_status_idx'::regclass)), '[[:space:]]', '', 'g')
    into v_definition;
  if v_definition is distinct from
       'createindexpayments_booking_status_idxonpublic.paymentsusingbtree(booking_id,status,created_atdesc)' then
    raise exception 'payments_booking_status_idx definition mismatch';
  end if;
  if (select i.indisunique from pg_catalog.pg_index i
      where i.indexrelid = 'public.payments_booking_status_idx'::regclass) then
    raise exception 'payments_booking_status_idx must be non-unique';
  end if;
  select count(*) into v_index_count
  from pg_catalog.pg_index i
  where i.indrelid = 'public.payments'::regclass;
  if v_index_count <> 4 then
    raise exception 'payments has unexpected additional or missing indexes';
  end if;
  end;
$phase10_index$;

-- Preserve deployed RLS policies and ACLs; only ensure RLS remains enabled.
alter table public.payments enable row level security;

-- Proposed least-privilege ACL (NOT applied by this draft): after comparing the
-- verified deployed ACL, service_role needs SELECT/INSERT/UPDATE for the current
-- repository; anon/authenticated need no direct payment-table privileges.
-- revoke all on table public.payments from public, anon, authenticated;
-- grant select, insert, update on table public.payments to service_role;

-- confirm_booking_payment(text,text,text,text) is intentionally untouched.
-- Its verified deployed implementation remains the source of payment/booking
-- confirmation behavior and is not replaced by this schema baseline.
