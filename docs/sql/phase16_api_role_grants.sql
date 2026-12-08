-- Phase 16: table privileges for the Supabase API roles. Additive only.
--
-- Newer Supabase projects do not grant API roles access to new tables
-- automatically. Earlier phases relied on those automatic grants, so the
-- server role was denied on some tables and the public hotel read policy
-- had no table privilege underneath it.
--
-- Safe to re-run.

-- Server-only access (the app reads and updates profiles with the service role)
grant select, insert, update, delete on table public.profiles to service_role;

-- Supabase audit payloads, written after supplier booking (phase 9)
grant select, insert on table public.booking_supplier_payloads to service_role;

-- Public hotel and room content; row-level policies hotels_read and
-- rooms_read (phase 2) already allow these reads
grant select on table public.hotels, public.rooms to anon, authenticated;

-- Make PostgREST pick up the changes immediately
notify pgrst, 'reload schema';
