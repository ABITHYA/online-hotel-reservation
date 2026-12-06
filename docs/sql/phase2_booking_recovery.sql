-- Phase 2 recovery: restore the missing booking foundation.
-- Existing profiles and prebooks tables are intentionally untouched.

-- Hotels: snapshots of supplier hotels
create table if not exists public.hotels (
  id uuid primary key default gen_random_uuid(),
  supplier text not null default 'liteapi',
  supplier_hotel_id text not null,
  name text not null,
  address text,
  city text,
  country text,
  star_rating numeric(2,1) check (star_rating between 0 and 5),
  main_image text,
  details jsonb,
  last_synced_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint hotels_supplier_uk unique (supplier, supplier_hotel_id)
);

create index if not exists hotels_city_idx on public.hotels (city);

-- Rooms: optional hotel room snapshots
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references public.hotels(id) on delete cascade,
  supplier_room_id text not null,
  name text not null,
  details jsonb,
  created_at timestamptz not null default now(),
  constraint rooms_hotel_room_uk unique (hotel_id, supplier_room_id)
);

-- Bookings
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null,
  user_id uuid not null references public.profiles(id) on delete restrict,
  hotel_id uuid not null references public.hotels(id) on delete restrict,
  room_id uuid references public.rooms(id) on delete set null,
  idempotency_key text not null check (char_length(idempotency_key) between 8 and 128),

  room_name text,
  room_details jsonb,
  supplier_offer_id text,
  supplier_rate_id text,
  board_name text,
  refundable_tag text,
  cancellation_policy jsonb,

  check_in date not null,
  check_out date not null,
  adults smallint not null check (adults between 1 and 30),
  children_ages smallint[] not null default '{}',
  rooms_count smallint not null check (rooms_count between 1 and 10),

  holder_first_name text not null,
  holder_last_name text not null,
  holder_email text not null,
  holder_phone text,
  guests jsonb not null default '[]',

  amount numeric(12,2) not null check (amount >= 0),
  currency char(3) not null,
  price_validated_at timestamptz,

  supplier_prebook_id text,
  supplier_booking_id text,
  supplier_confirmed_at timestamptz,
  supplier_last_error text,

  status text not null default 'pending_payment'
    check (status in ('pending_payment','payment_verified','confirming','confirmed','failed','needs_review','cancelled')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid','paid','failed','refund_pending','refunded')),
  failure_reason text,
  expires_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint bookings_reference_uk unique (reference),
  constraint bookings_idem_uk unique (user_id, idempotency_key),
  constraint bookings_supplier_booking_uk unique (supplier_booking_id),
  constraint bookings_dates_chk check (check_out > check_in)
);

create index if not exists bookings_user_created_idx
  on public.bookings (user_id, created_at desc);
create index if not exists bookings_status_idx on public.bookings (status);
create index if not exists bookings_hotel_idx on public.bookings (hotel_id);
create index if not exists bookings_pending_expiry_idx
  on public.bookings (expires_at) where status = 'pending_payment';

-- Booking status audit trail
create table if not exists public.booking_events (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings(id) on delete cascade,
  status text not null,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists booking_events_booking_idx
  on public.booking_events (booking_id, created_at);

-- Update triggers, created only if missing
do $$
begin
  if not exists (
    select 1 from pg_trigger
    where tgrelid = 'public.hotels'::regclass
      and tgname = 'hotels_updated'
      and not tgisinternal
  ) then
    create trigger hotels_updated
      before update on public.hotels
      for each row execute function public.set_updated_at();
  end if;

  if not exists (
    select 1 from pg_trigger
    where tgrelid = 'public.bookings'::regclass
      and tgname = 'bookings_updated'
      and not tgisinternal
  ) then
    create trigger bookings_updated
      before update on public.bookings
      for each row execute function public.set_updated_at();
  end if;
end $$;

-- Atomic guarded booking status transition
create or replace function public.transition_booking(
  p_id uuid,
  p_from text[],
  p_to text,
  p_note text default null,
  p_failure_reason text default null
) returns setof public.bookings
language plpgsql
as $$
declare
  r public.bookings;
begin
  update public.bookings
     set status = p_to,
         failure_reason = coalesce(p_failure_reason, failure_reason)
   where id = p_id
     and status = any(p_from)
   returning * into r;

  if found then
    insert into public.booking_events (booking_id, status, note)
    values (p_id, p_to, p_note);
    return next r;
  end if;

  return;
end;
$$;

revoke execute on function public.transition_booking(uuid, text[], text, text, text)
  from public, anon, authenticated;
grant execute on function public.transition_booking(uuid, text[], text, text, text)
  to service_role;

-- Server-side writes only; owners may read their own bookings and events
alter table public.hotels enable row level security;
alter table public.rooms enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_events enable row level security;

revoke insert, update, delete on public.bookings, public.booking_events,
  public.hotels, public.rooms from anon, authenticated;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='hotels' and policyname='hotels_read') then
    create policy hotels_read on public.hotels
      for select to anon, authenticated using (true);
  end if;

  if not exists (select 1 from pg_policies where schemaname='public' and tablename='rooms' and policyname='rooms_read') then
    create policy rooms_read on public.rooms
      for select to anon, authenticated using (true);
  end if;

  if not exists (select 1 from pg_policies where schemaname='public' and tablename='bookings' and policyname='bookings_select_own') then
    create policy bookings_select_own on public.bookings
      for select to authenticated using (user_id = auth.uid());
  end if;

  if not exists (select 1 from pg_policies where schemaname='public' and tablename='booking_events' and policyname='booking_events_select_own') then
    create policy booking_events_select_own on public.booking_events
      for select to authenticated
      using (
        exists (
          select 1 from public.bookings b
          where b.id = booking_id and b.user_id = auth.uid()
        )
      );
  end if;
end $$;

-- Explicit service-role table and sequence access for server repositories
grant all privileges on table public.hotels, public.rooms,
  public.bookings, public.booking_events to service_role;
grant usage, select on all sequences in schema public to service_role;
