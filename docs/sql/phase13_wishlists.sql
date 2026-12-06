-- Phase 13: owner-scoped saved hotels.
-- Apply manually after reviewing. This migration has not been executed.

create table public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  hotel_id uuid not null references public.hotels(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint wishlists_user_hotel_uk unique (user_id, hotel_id)
);

-- These indexes support user history ordering and hotel FK checks/deletes.
create index wishlists_user_created_idx
  on public.wishlists (user_id, created_at desc);
create index wishlists_hotel_id_idx on public.wishlists (hotel_id);

alter table public.wishlists enable row level security;

revoke all on table public.wishlists from PUBLIC, anon, authenticated;
grant select, delete on table public.wishlists to authenticated;
grant insert (user_id, hotel_id) on table public.wishlists to authenticated;
grant select, delete on table public.wishlists to service_role;
grant insert (user_id, hotel_id) on table public.wishlists to service_role;

create policy wishlists_select_own
  on public.wishlists for select to authenticated
  using ((select auth.uid()) = user_id);

create policy wishlists_insert_own
  on public.wishlists for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy wishlists_delete_own
  on public.wishlists for delete to authenticated
  using ((select auth.uid()) = user_id);

comment on table public.wishlists is
  'Customer-saved hotels. Users can read, add, and remove only their own rows.';
