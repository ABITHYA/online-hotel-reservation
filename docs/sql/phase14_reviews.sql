-- Phase 14: customer hotel reviews and admin moderation.
-- Manual review/application only. This migration has not been executed.

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  hotel_id uuid not null references public.hotels(id) on delete cascade,
  booking_id uuid not null references public.bookings(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  title text not null check (char_length(btrim(title)) between 3 and 120),
  body text not null check (char_length(btrim(body)) between 10 and 4000),
  status text not null default 'pending'
    check (status in ('pending', 'published', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reviews_booking_uk unique (booking_id)
);

-- The unique booking constraint prevents duplicate reviews. These indexes cover
-- owner history, the public published feed, and the administrator pending queue.
create index reviews_user_created_idx
  on public.reviews (user_id, created_at desc);
create index reviews_published_hotel_created_idx
  on public.reviews (hotel_id, created_at desc)
  where status = 'published';
create index reviews_pending_created_idx
  on public.reviews (created_at asc)
  where status = 'pending';

alter table public.reviews enable row level security;

revoke all on table public.reviews from PUBLIC, anon, authenticated;
grant select on table public.reviews to anon, authenticated;
grant insert (user_id, hotel_id, booking_id, rating, title, body)
  on table public.reviews to authenticated;
grant select on table public.reviews to service_role;
grant insert (user_id, hotel_id, booking_id, rating, title, body)
  on table public.reviews to service_role;
grant update (status, updated_at) on table public.reviews to service_role;

create policy reviews_read_published
  on public.reviews for select to anon, authenticated
  using (status = 'published');

create policy reviews_insert_own_confirmed_booking
  on public.reviews for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'pending'
    and exists (
      select 1
      from public.bookings b
      where b.id = reviews.booking_id
        and b.user_id = reviews.user_id
        and b.hotel_id = reviews.hotel_id
        and b.status = 'confirmed'
    )
  );

comment on table public.reviews is
  'One customer review per booking; new reviews remain pending until administrator moderation.';
