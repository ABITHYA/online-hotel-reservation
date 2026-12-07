-- Phase 15: customer contact and hotel enquiries.
-- The app writes and reads through its server-only Supabase service-role client.
-- RLS is enabled with no customer policies, so anon/authenticated clients cannot
-- read or modify private enquiries. Admin API authorization remains server-side.

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 150),
  email text not null check (char_length(email) <= 254),
  phone text not null check (char_length(phone) between 7 and 30),
  subject text not null check (char_length(subject) between 2 and 160),
  enquiry_type text not null check (enquiry_type in (
    'general', 'booking_support', 'cancellation', 'payment_issue',
    'hotel_information', 'other'
  )),
  booking_id text check (booking_id is null or char_length(booking_id) <= 100),
  message text not null check (char_length(message) between 10 and 5000),
  status text not null default 'new' check (status in ('new', 'in_progress', 'resolved')),
  admin_notes text not null default '' check (char_length(admin_notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists enquiries_status_created_idx
  on public.enquiries (status, created_at desc);
create index if not exists enquiries_created_idx
  on public.enquiries (created_at desc);
create index if not exists enquiries_email_lower_idx
  on public.enquiries (lower(email));

alter table public.enquiries enable row level security;
revoke all on table public.enquiries from anon, authenticated;
grant all on table public.enquiries to service_role;

comment on table public.enquiries is
  'Private customer contact submissions; access only through server APIs with admin authorization.';

notify pgrst, 'reload schema';
