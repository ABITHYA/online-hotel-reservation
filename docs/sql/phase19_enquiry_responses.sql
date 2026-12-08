-- Phase 19: customer-linked enquiries and persisted admin response history.
-- Manual application only. Existing enquiry and review records are preserved.

alter table public.enquiries
  add column if not exists user_id uuid references public.profiles(id) on delete set null;

alter table public.enquiries alter column status set default 'open';

create index if not exists enquiries_user_created_idx
  on public.enquiries (user_id, created_at desc)
  where user_id is not null;

alter table public.enquiries drop constraint if exists enquiries_status_check;
alter table public.enquiries
  add constraint enquiries_status_check
  check (status in ('new', 'in_progress', 'open', 'awaiting_customer', 'resolved'));

create table if not exists public.enquiry_responses (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references public.enquiries(id) on delete restrict,
  admin_id uuid not null references public.profiles(id) on delete restrict,
  response_text text not null check (char_length(btrim(response_text)) between 2 and 5000),
  email_status text not null default 'pending'
    check (email_status in ('pending', 'sent', 'failed', 'not_configured', 'unknown')),
  email_provider_id text,
  email_error_code text,
  email_sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists enquiry_responses_enquiry_created_idx
  on public.enquiry_responses (enquiry_id, created_at asc);

alter table public.enquiry_responses enable row level security;
revoke all on table public.enquiries from public, anon, authenticated;
grant select (id, user_id, name, email, phone, subject, enquiry_type, booking_id, message, status, created_at, updated_at)
  on table public.enquiries to authenticated;
grant insert (user_id, name, email, phone, subject, enquiry_type, booking_id, message)
  on table public.enquiries to authenticated;

drop policy if exists enquiries_customer_select_own on public.enquiries;
create policy enquiries_customer_select_own on public.enquiries
  for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists enquiries_customer_insert_own on public.enquiries;
create policy enquiries_customer_insert_own on public.enquiries
  for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'open');

revoke all on table public.enquiry_responses from public, anon, authenticated;
grant select, insert, update on table public.enquiry_responses to service_role;
grant select (id, enquiry_id, response_text, created_at)
  on table public.enquiry_responses to authenticated;

drop policy if exists enquiry_responses_customer_select_own on public.enquiry_responses;
create policy enquiry_responses_customer_select_own on public.enquiry_responses
  for select to authenticated
  using (
    exists (
      select 1 from public.enquiries e
      where e.id = enquiry_responses.enquiry_id
        and e.user_id = (select auth.uid())
    )
  );

create or replace function public.add_enquiry_response(
  p_enquiry_id uuid,
  p_admin_id uuid,
  p_response text
) returns public.enquiry_responses
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_response public.enquiry_responses%rowtype;
begin
  if p_response is null or char_length(btrim(p_response)) < 2 or char_length(p_response) > 5000 then
    raise exception 'Invalid enquiry response' using errcode = '22023';
  end if;

  update public.enquiries
     set status = 'awaiting_customer', updated_at = pg_catalog.now()
   where id = p_enquiry_id;
  if not found then
    raise exception 'Enquiry not found' using errcode = 'P0002';
  end if;

  insert into public.enquiry_responses (enquiry_id, admin_id, response_text)
  values (p_enquiry_id, p_admin_id, btrim(p_response))
  returning * into v_response;
  return v_response;
end;
$function$;

alter function public.add_enquiry_response(uuid, uuid, text) owner to postgres;
revoke all on function public.add_enquiry_response(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.add_enquiry_response(uuid, uuid, text) to service_role;

notify pgrst, 'reload schema';
