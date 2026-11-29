
-- Phase 8: rebuild public.prebooks (server-only; payment reference encrypted by the application)
-- Aborts if the table holds rows or another table references it.

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

do $$
declare n bigint;
begin
  if to_regclass('public.prebooks') is not null then
    execute 'select count(*) from public.prebooks' into n;
    if n > 0 then
      raise exception 'public.prebooks contains % row(s). If they are only sandbox test rows run "delete from public.prebooks;" and then run this script again.', n;
    end if;
    if exists (select 1 from pg_constraint where confrelid = 'public.prebooks'::regclass) then
      raise exception 'Another table has a foreign key to public.prebooks. Stop and review before dropping it.';
    end if;
  end if;
end $$;

drop table if exists public.prebooks;

create table public.prebooks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  offer_token_hash text not null check (char_length(offer_token_hash) = 64),
  hotel_supplier_id text not null,
  stay jsonb not null,
  snapshot jsonb not null,
  status text not null default 'creating'
    check (status in ('creating','active','needs_confirmation','expired','failed','consumed')),
  currency char(3),
  supplier_total numeric(12,2) check (supplier_total >= 0),
  requires_confirmation boolean not null default false,
  changes jsonb not null default '[]'::jsonb,
  confirmed_at timestamptz,
  supplier_prebook_id text,
  transaction_id_enc text,
  transaction_id_hash text,
  supplier_response jsonb,
  failure_code text,
  failure_message text,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint prebooks_user_token_uk unique (user_id, offer_token_hash)
);

create unique index prebooks_supplier_prebook_uk
  on public.prebooks (supplier_prebook_id)
  where supplier_prebook_id is not null;

create unique index prebooks_txn_hash_uk
  on public.prebooks (transaction_id_hash)
  where transaction_id_hash is not null;

create index prebooks_user_created_idx
  on public.prebooks (user_id, created_at desc);

create index prebooks_open_expiry_idx
  on public.prebooks (expires_at)
  where status in ('creating','active','needs_confirmation');

create trigger prebooks_updated before update on public.prebooks
  for each row execute function public.set_updated_at();

alter table public.prebooks enable row level security;
revoke all on public.prebooks from anon, authenticated;
