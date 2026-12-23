-- Replaces the July 2025 prototype schema with per-route credits.
-- The prototype had no customers (confirmed by the owner on 2026-12-23), so its
-- tables are dropped, not converted. Everyone who already has a login gets a
-- fresh profile with the free route.

drop view if exists public.stripe_user_subscriptions;
drop view if exists public.stripe_user_orders;
drop table if exists public.street_view_usage, public.gpx_files, public.credit_transactions,
  public.user_profiles, public.stripe_orders, public.stripe_subscriptions, public.stripe_customers;
drop function if exists public.deduct_credits(text, integer, text, uuid);
drop function if exists public.add_credits(text, integer, text, text);
drop function if exists public.get_user_credits(text);
drop function if exists public.update_updated_at_column();
drop type if exists public.stripe_subscription_status;
drop type if exists public.stripe_order_status;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  route_credits integer not null default 0 check (route_credits >= 0),
  welcome_credit_available boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.routes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  -- Hash of the stops: uploading the same file again opens the existing route.
  fingerprint text not null check (fingerprint ~ '^[0-9a-f]{64}$'),
  -- [[lat, lon, heading, metres from start], ...]
  stops jsonb not null check (
    jsonb_typeof(stops) = 'array'
    and jsonb_array_length(stops) between 2 and 5001
    and pg_column_size(stops) < 1000000
    and not (stops @? 'strict $[*] ? (
      @.type() != "array" || @.size() != 4 ||
      @[0].type() != "number" || @[0] < -90 || @[0] > 90 ||
      @[1].type() != "number" || @[1] < -180 || @[1] > 180 ||
      @[2].type() != "number" || @[2] < 0 || @[2] > 360 ||
      @[3].type() != "number" || @[3] < 0 || @[3] > 2147483647
    )')
  ),
  distance_m integer not null check (distance_m > 0),
  unlocked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, fingerprint)
);

-- Orders outlive the account: sales records have to be kept for bookkeeping.
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  stripe_session_id text not null unique,
  stripe_payment_intent text not null unique,
  pack text not null,
  credits integer not null check (credits > 0),
  unspent_credits integer not null default 0 check (unspent_credits between 0 and credits),
  credited_at timestamptz,
  amount_total integer not null check (amount_total >= 0),
  currency text not null,
  status text not null default 'paid' check (status in ('paid', 'refunded')),
  created_at timestamptz not null default now()
);
create index orders_user_id on public.orders (user_id, created_at desc);
create index orders_spendable on public.orders (user_id, credited_at, id) where unspent_credits > 0;

-- Stripe may deliver a refund before the corresponding Checkout event.
create table public.pending_refunds (
  stripe_payment_intent text primary key
);
alter table public.pending_refunds enable row level security;
revoke all on public.pending_refunds from public, anon, authenticated;

create table public.credit_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  delta integer not null check (delta <> 0),
  reason text not null check (reason in ('welcome', 'purchase', 'unlock', 'refund')),
  route_id uuid references public.routes (id) on delete set null,
  order_id uuid references public.orders (id) on delete set null,
  created_at timestamptz not null default now()
);
create index credit_ledger_user_id on public.credit_ledger (user_id, created_at desc);
create index credit_ledger_route_id on public.credit_ledger (route_id);
create index credit_ledger_order_id on public.credit_ledger (order_id);

-- Access. Supabase grants broad defaults, so start from nothing.
alter table public.profiles enable row level security;
alter table public.routes enable row level security;
alter table public.orders enable row level security;
alter table public.credit_ledger enable row level security;

revoke all on public.profiles, public.routes, public.orders, public.credit_ledger from public, anon, authenticated;

grant select on public.profiles, public.orders, public.credit_ledger to authenticated;
grant select, delete on public.routes to authenticated;
-- No update, and no way to set user_id or unlocked_at.
grant insert (name, fingerprint, stops, distance_m) on public.routes to authenticated;
grant all on public.profiles, public.routes, public.orders, public.credit_ledger to service_role;

create policy "read own profile" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "read own routes" on public.routes for select to authenticated
  using (user_id = (select auth.uid()));
create policy "add own routes" on public.routes for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "delete own routes" on public.routes for delete to authenticated
  using (user_id = (select auth.uid()));
create policy "read own orders" on public.orders for select to authenticated
  using (user_id = (select auth.uid()));
create policy "read own ledger" on public.credit_ledger for select to authenticated
  using (user_id = (select auth.uid()));

-- New logins get a profile and one free route.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, route_credits, welcome_credit_available) values (new.id, 1, true);
  insert into public.credit_ledger (user_id, delta, reason) values (new.id, 1, 'welcome');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.profiles (id, route_credits, welcome_credit_available) select id, 1, true from auth.users;
insert into public.credit_ledger (user_id, delta, reason) select id, 1, 'welcome' from auth.users;

-- Keeps one account from filling the database with unpaid routes.
create function public.limit_locked_routes() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.profiles where id = new.user_id for update;
  if (select count(*) from public.routes where user_id = new.user_id and unlocked_at is null) >= 20 then
    raise exception 'too_many_locked_routes' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger limit_locked_routes before insert on public.routes
  for each row execute function public.limit_locked_routes();

-- Spends one credit. Calling it again for an unlocked route is free.
create function public.unlock_route(p_route_id uuid) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_credits integer;
  v_welcome boolean;
  v_order uuid;
  v_unlocked timestamptz;
begin
  -- The profile lock makes simultaneous unlocks take turns.
  select route_credits, welcome_credit_available into v_credits, v_welcome
    from public.profiles where id = v_user for update;
  if not found then raise exception 'not_signed_in' using errcode = 'P0001'; end if;

  select unlocked_at into v_unlocked from public.routes
    where id = p_route_id and user_id = v_user for update;
  if not found then raise exception 'route_not_found' using errcode = 'P0001'; end if;
  if v_unlocked is not null then return v_unlocked; end if;
  if v_credits < 1 then raise exception 'no_credits' using errcode = 'P0001'; end if;

  -- Use the free credit first, then the oldest pack with credits remaining.
  if not v_welcome then
    select id into strict v_order from public.orders
      where user_id = v_user and unspent_credits > 0
      order by credited_at, id limit 1;
    update public.orders set unspent_credits = unspent_credits - 1 where id = v_order;
  end if;
  update public.profiles set route_credits = route_credits - 1, welcome_credit_available = false where id = v_user;
  update public.routes set unlocked_at = now() where id = p_route_id returning unlocked_at into v_unlocked;
  insert into public.credit_ledger (user_id, delta, reason, route_id, order_id)
    values (v_user, -1, 'unlock', p_route_id, v_order);
  return v_unlocked;
end $$;

-- Called by the Stripe webhook. Returns false when the session was already handled.
create function public.fulfil_order(
  p_user_id uuid, p_session_id text, p_payment_intent text, p_pack text,
  p_credits integer, p_amount_total integer, p_currency text
) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_order uuid;
  v_user uuid;
  v_refunded boolean;
  v_credited_at timestamptz;
begin
  -- Serialize these two webhook operations even when there is no order row yet.
  perform pg_advisory_xact_lock(hashtextextended(p_payment_intent, 0));

  -- Null when the account was deleted between paying and this call. The order is
  -- still recorded, so it can be found and refunded.
  select id into v_user from public.profiles where id = p_user_id for update;

  delete from public.pending_refunds where stripe_payment_intent = p_payment_intent;
  v_refunded := found;
  if v_user is not null and not v_refunded then v_credited_at := clock_timestamp(); end if;

  insert into public.orders (
    user_id, stripe_session_id, stripe_payment_intent, pack, credits, amount_total, currency,
    status, unspent_credits, credited_at
  ) values (
    v_user, p_session_id, p_payment_intent, p_pack, p_credits, p_amount_total, p_currency,
    case when v_refunded then 'refunded' else 'paid' end,
    case when v_credited_at is not null then p_credits else 0 end,
    v_credited_at
  )
    on conflict (stripe_session_id) do nothing
    returning id into v_order;
  if v_order is null then return false; end if;

  if v_credited_at is not null then
    update public.profiles set route_credits = route_credits + p_credits where id = v_user;
    insert into public.credit_ledger (user_id, delta, reason, order_id) values (v_user, p_credits, 'purchase', v_order);
  end if;
  return true;
end $$;

-- Called by the Stripe webhook for full refunds. Takes back what is left of the
-- pack; routes that were already unlocked stay unlocked.
create function public.refund_order(p_payment_intent text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_payment_intent, 0));
  select * into v_order from public.orders where stripe_payment_intent = p_payment_intent;
  if not found then
    insert into public.pending_refunds values (p_payment_intent) on conflict do nothing;
    return found;
  end if;
  if v_order.status = 'refunded' then return false; end if;

  -- Unlocks, payments and account deletion also lock the profile before
  -- changing an order. Reread the pack after waiting for an unlock.
  perform 1 from public.profiles where id = v_order.user_id for update;
  select * into v_order from public.orders where id = v_order.id;
  update public.orders set status = 'refunded', unspent_credits = 0 where id = v_order.id;
  if v_order.user_id is not null and v_order.unspent_credits > 0 then
    update public.profiles set route_credits = route_credits - v_order.unspent_credits where id = v_order.user_id;
    insert into public.credit_ledger (user_id, delta, reason, order_id)
      values (v_order.user_id, -v_order.unspent_credits, 'refund', v_order.id);
  end if;
  return true;
end $$;

revoke all on function public.handle_new_user(), public.limit_locked_routes() from public, anon, authenticated;
revoke all on function public.unlock_route(uuid) from public, anon;
grant execute on function public.unlock_route(uuid) to authenticated;
revoke all on function public.fulfil_order(uuid, text, text, text, integer, integer, text) from public, anon, authenticated;
revoke all on function public.refund_order(text) from public, anon, authenticated;
grant execute on function public.fulfil_order(uuid, text, text, text, integer, integer, text) to service_role;
grant execute on function public.refund_order(text) to service_role;
