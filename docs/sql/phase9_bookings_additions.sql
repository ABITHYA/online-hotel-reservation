-- Phase 9: additions for booking creation. Additive only.

alter table public.bookings
  add column if not exists prebook_id uuid references public.prebooks(id) on delete restrict,
  add column if not exists supplier_status text,
  add column if not exists payment_mode text,
  add column if not exists price_basis text not null default 'supplier_total_provisional';

-- One booking per prebook, enforced by the database
create unique index if not exists bookings_prebook_uk
  on public.bookings (prebook_id)
  where prebook_id is not null;

-- Sanitized supplier payloads for audit; server-only
create table if not exists public.booking_supplier_payloads (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings(id) on delete cascade,
  kind text not null check (kind in ('prebook_response','book_response','book_error')),
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists booking_supplier_payloads_booking_idx
  on public.booking_supplier_payloads (booking_id, created_at);

alter table public.booking_supplier_payloads enable row level security;
revoke all on public.booking_supplier_payloads from anon, authenticated;
