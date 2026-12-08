-- Phase 18: persist WhatsApp consent separately from message delivery.
-- This migration adds preference and booking-time consent snapshots only.
-- It does not configure a WhatsApp provider or send notifications.

alter table public.profiles
  add column if not exists whatsapp_notifications_enabled boolean not null default false;

alter table public.bookings
  add column if not exists whatsapp_coordination_consent boolean not null default false;
