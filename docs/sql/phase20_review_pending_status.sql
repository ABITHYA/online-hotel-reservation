-- Phase 20: keep server-created reviews in the moderation queue.
-- Apply after Phase 14. No existing review rows or statuses are changed.

alter table public.reviews
  alter column status set default 'pending';

-- Customer requests go through the server-only service-role API, which assigns
-- the pending status. Direct anon/authenticated clients remain unable to insert.
grant insert (status) on table public.reviews to service_role;

notify pgrst, 'reload schema';
