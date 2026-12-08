-- Phase 15: allow the audited admin workflow to mark completed stays.
-- Apply after phase2_booking_recovery.sql. This does not change payment_status.

alter table public.bookings
  drop constraint if exists bookings_status_check;

alter table public.bookings
  add constraint bookings_status_check
  check (status in (
    'pending_payment',
    'payment_verified',
    'confirming',
    'confirmed',
    'completed',
    'failed',
    'needs_review',
    'cancelled'
  ));
