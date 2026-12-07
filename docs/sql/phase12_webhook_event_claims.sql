-- Phase 12: fenced processing claims for Razorpay webhook events.
-- Apply only after verifying the deployed public.webhook_events definition.
-- Additive: preserves existing event rows, policies, RLS, and table grants.

alter table public.webhook_events
  add column if not exists processing_token uuid,
  add column if
  not exists claimed_at timestamptz;

create index if not exists webhook_events_received_claim_idx
  on public.webhook_events (claimed_at, created_at)
  where status = 'received';

-- New rows and failed rows are claimed immediately. A received event is
-- reclaimed only after its lease expires. Legacy received rows without claim
-- metadata become reclaimable only after a fixed, conservative 10 minutes.
create or replace function public.claim_webhook_event(
  p_provider text,
  p_event_id text,
  p_event jsonb,
  p_processing_token uuid,
  p_lease_seconds integer default 300
)
returns table (claim_state text, claimed boolean)
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_status text;
begin
  if p_provider is null or p_provider = '' or p_event_id is null or p_event_id = ''
     or p_event is null or p_processing_token is null
     or p_lease_seconds is null or p_lease_seconds < 30 or p_lease_seconds > 900 then
    raise exception 'invalid webhook claim parameters' using errcode = '22023';
  end if;

  return query
  insert into public.webhook_events as current_event
    (provider, event_id, event, status, processing_token, claimed_at, error, processed_at)
  values
    (p_provider, p_event_id, p_event, 'received', p_processing_token, clock_timestamp(), null, null)
  on conflict (provider, event_id) do update
    set status = 'received',
        processing_token = excluded.processing_token,
        claimed_at = clock_timestamp(),
        error = null,
        processed_at = null
  where current_event.status = 'failed'
     or (current_event.status = 'received' and (
       (current_event.claimed_at is not null
          and current_event.claimed_at <= clock_timestamp() - (p_lease_seconds * interval '1 second'))
       or (current_event.claimed_at is null
          and current_event.created_at <= clock_timestamp() - interval '10 minutes')
     ))
  returning 'claimed'::text, true;

  if found then return; end if;

  select e.status into v_status
  from public.webhook_events e
  where e.provider = p_provider and e.event_id = p_event_id;

  if not found then
    -- Defensive: a concurrent delete or unavailable row is never treated as claimed.
    return query select 'unavailable'::text, false;
  elsif v_status = 'processed' then
    return query select 'processed'::text, false;
  else
    return query select 'busy'::text, false;
  end if;
end;
$function$;

create or replace function public.complete_webhook_event(
  p_provider text,
  p_event_id text,
  p_processing_token uuid
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
begin
  if p_processing_token is null then return false; end if;
  update public.webhook_events e
     set status = 'processed', processed_at = clock_timestamp(), error = null,
         processing_token = null, claimed_at = null
   where e.provider = p_provider and e.event_id = p_event_id
     and e.status = 'received' and e.processing_token = p_processing_token;
  return found;
end;
$function$;

create or replace function public.fail_webhook_event(
  p_provider text,
  p_event_id text,
  p_processing_token uuid,
  p_error text
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
begin
  if p_processing_token is null then return false; end if;
  update public.webhook_events e
     set status = 'failed', error = left(coalesce(p_error, 'Webhook processing failed'), 300),
         processing_token = null, claimed_at = null
   where e.provider = p_provider and e.event_id = p_event_id
     and e.status = 'received' and e.processing_token = p_processing_token;
  return found;
end;
$function$;

alter function public.claim_webhook_event(text, text, jsonb, uuid, integer) owner to postgres;
alter function public.complete_webhook_event(text, text, uuid) owner to postgres;
alter function public.fail_webhook_event(text, text, uuid, text) owner to postgres;

revoke all on function public.claim_webhook_event(text, text, jsonb, uuid, integer) from public, anon, authenticated;
revoke all on function public.complete_webhook_event(text, text, uuid) from public, anon, authenticated;
revoke all on function public.fail_webhook_event(text, text, uuid, text) from public, anon, authenticated;
grant execute on function public.claim_webhook_event(text, text, jsonb, uuid, integer) to service_role;
grant execute on function public.complete_webhook_event(text, text, uuid) to service_role;
grant execute on function public.fail_webhook_event(text, text, uuid, text) to service_role;

comment on function public.claim_webhook_event(text, text, jsonb, uuid, integer) is
  'Atomic claim or lease-expiry reclaim. Legacy unclaimed received rows require age >= 10 minutes.';
comment on function public.complete_webhook_event(text, text, uuid) is
  'Fenced completion; only the current processing token can mark an event processed.';
comment on function public.fail_webhook_event(text, text, uuid, text) is
  'Fenced failure; only the current processing token can mark an event failed.';

-- Rollback only after application RPC use is disabled. Keep event rows; dropping
-- the fencing columns while workers may be active would reintroduce stale writes.
