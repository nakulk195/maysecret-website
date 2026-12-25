-- Additive, server-only checkout intent storage for the Festive Glow BOGO sale.
-- This migration does not alter existing cart rows or product prices.

begin;

alter table public.orders
  add column if not exists promotion jsonb;

alter table public.order_items
  add column if not exists promotion_id text;

create table if not exists public.checkout_intents (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  razorpay_order_id text unique not null,
  amount numeric not null check (amount > 0),
  quote jsonb not null,
  status text not null default 'created' check (status in ('created', 'completed', 'expired')),
  expires_at timestamptz not null,
  created_at timestamptz not null default timezone('utc'::text, now()),
  completed_at timestamptz
);

create index if not exists checkout_intents_user_created_idx
  on public.checkout_intents(user_id, created_at desc);

-- This locks finalization of *new* Razorpay orders without imposing a new
-- uniqueness constraint on historical orders that may already contain legacy
-- duplicate IDs.
create table if not exists public.checkout_finalizations (
  razorpay_order_id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  created_at timestamptz not null default timezone('utc'::text, now()),
  completed_at timestamptz
);

alter table public.checkout_intents enable row level security;
alter table public.checkout_finalizations enable row level security;

-- All order writes now go through the authenticated Vercel functions, which
-- calculate prices from the database. Keeping client INSERT/UPDATE policies
-- would let a browser bypass that validation with direct Data API calls.
do $$
declare
  policy_record record;
begin
  for policy_record in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('orders', 'order_items')
      and cmd in ('INSERT', 'UPDATE', 'ALL')
  loop
    execute format('drop policy if exists %I on %I.%I', policy_record.policyname, policy_record.schemaname, policy_record.tablename);
  end loop;
end $$;

revoke insert, update on public.orders from authenticated;
revoke insert, update on public.order_items from authenticated;
revoke all on public.checkout_intents from anon, authenticated;
revoke all on public.checkout_finalizations from anon, authenticated;

-- No policies and no grants are intentionally added for the checkout tables.
-- Browser clients cannot read or write them; Vercel uses the Supabase
-- service-role key only.

commit;
