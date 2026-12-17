-- STEP Store backend v1 — Supabase / PostgreSQL
-- Execute once in Supabase SQL Editor. Re-runnable where practical.
-- Browser clients may use ONLY the anon/publishable key. Never expose service_role.

create extension if not exists pgcrypto;

do $$ begin create type public.app_role as enum ('customer','admin','manager','product_manager','support'); exception when duplicate_object then null; end $$;
do $$ begin create type public.order_status as enum ('pending','paid','processing','shipped','delivered','cancelled','refunded'); exception when duplicate_object then null; end $$;
do $$ begin create type public.payment_status as enum ('unpaid','pending','paid','failed','refunded'); exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text unique,
  role public.app_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(), name text not null unique,
  slug text not null unique, active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(), name text not null, slug text not null unique,
  brand text not null default '', description text not null default '',
  category_id uuid references public.categories(id) on delete set null,
  price_irr bigint not null check (price_irr >= 0),
  compare_at_price_irr bigint check (compare_at_price_irr is null or compare_at_price_irr >= price_irr),
  image_url text, active boolean not null default false, featured boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists products_active_category_idx on public.products(active,category_id);
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
  sku text not null unique, size_eu integer not null check (size_eu between 20 and 55),
  color text not null, stock integer not null default 0 check (stock >= 0),
  active boolean not null default true, unique(product_id,size_eu,color)
);
create index if not exists variants_product_idx on public.product_variants(product_id);
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  recipient_name text not null check(length(trim(recipient_name)) between 2 and 100),
  phone text not null check(phone ~ '^09[0-9]{9}$'), province text not null, city text not null,
  postal_code text not null check(postal_code ~ '^[0-9]{10}$'),
  address_line text not null check(length(trim(address_line)) between 10 and 500),
  is_default boolean not null default false, created_at timestamptz not null default now()
);
create index if not exists addresses_user_idx on public.addresses(user_id);
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(), order_number bigint generated always as identity unique,
  user_id uuid not null references auth.users(id), address_snapshot jsonb not null,
  shipping_method text not null check(shipping_method in ('post','express','pickup')),
  status public.order_status not null default 'pending', payment_status public.payment_status not null default 'unpaid',
  subtotal_irr bigint not null check(subtotal_irr >= 0), shipping_irr bigint not null check(shipping_irr >= 0),
  total_irr bigint not null check(total_irr = subtotal_irr + shipping_irr),
  idempotency_key uuid not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(user_id,idempotency_key)
);
-- Upgrade compatibility for the previously distributed Phase 3 schema.
alter table public.orders add column if not exists shipping_method text not null default 'post';
create index if not exists orders_user_created_idx on public.orders(user_id,created_at desc);
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null, sku text, size_eu integer not null, color text not null,
  unit_price_irr bigint not null check(unit_price_irr >= 0), quantity integer not null check(quantity between 1 and 20),
  line_total_irr bigint generated always as(unit_price_irr*quantity) stored
);
create index if not exists order_items_order_idx on public.order_items(order_id);
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null, provider_reference text unique, amount_irr bigint not null check(amount_irr >= 0),
  status public.payment_status not null default 'pending', verified_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(), email text not null unique,
  created_at timestamptz not null default now(), active boolean not null default true
);

create or replace function public.set_updated_at() returns trigger language plpgsql set search_path=public as $$
begin new.updated_at=now(); return new; end $$;
drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at before update on public.products for each row execute function public.set_updated_at();
drop trigger if exists orders_updated_at on public.orders;
create trigger orders_updated_at before update on public.orders for each row execute function public.set_updated_at();

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path=public,pg_temp
as $$ select exists(select 1 from public.profiles where id=auth.uid() and role in ('admin','manager','product_manager','support')); $$;
create or replace function public.can_manage_catalog()
returns boolean language sql stable security definer set search_path=public,pg_temp
as $$ select exists(select 1 from public.profiles where id=auth.uid() and role in ('admin','manager','product_manager')); $$;
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public,pg_temp
as $$ begin
  insert into public.profiles(id,full_name,phone)
  values(new.id,nullif(new.raw_user_meta_data->>'full_name',''),nullif(new.phone,''))
  on conflict(id) do nothing; return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Checkout is atomic: server-side prices, stock locks, shipping fee and idempotency.
-- Shipping: post=450,000 IRR; express=850,000 IRR; pickup=0 IRR.
create or replace function public.create_order(p_address_id uuid,p_items jsonb,p_idempotency_key uuid,p_shipping_method text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp
as $$
declare
  v_user uuid:=auth.uid(); v_address public.addresses%rowtype; v_order public.orders%rowtype;
  v_item jsonb; v_variant public.product_variants%rowtype; v_product public.products%rowtype;
  v_subtotal bigint:=0; v_qty integer; v_shipping bigint;
  v_existing public.orders%rowtype; v_variant_id uuid;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_idempotency_key is null then raise exception 'IDEMPOTENCY_REQUIRED'; end if;
  if p_shipping_method is null or p_shipping_method not in ('post','express','pickup') then raise exception 'INVALID_SHIPPING_METHOD'; end if;
  v_shipping:=case p_shipping_method when 'post' then 450000 when 'express' then 850000 else 0 end;
  if p_items is null or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)=0 or jsonb_array_length(p_items)>30 then raise exception 'INVALID_ITEMS'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user::text||':'||p_idempotency_key::text,0));
  select * into v_existing from public.orders where user_id=v_user and idempotency_key=p_idempotency_key;
  if found then return jsonb_build_object('order_id',v_existing.id,'order_number',v_existing.order_number,'total_irr',v_existing.total_irr,'status',v_existing.status); end if;
  select * into v_address from public.addresses where id=p_address_id and user_id=v_user;
  if not found then raise exception 'ADDRESS_NOT_FOUND'; end if;
  -- Reject duplicate variant IDs so stock cannot be over-allocated by repeated lines.
  if exists(select 1 from (select (value->>'variant_id')::uuid id from jsonb_array_elements(p_items)) q group by id having count(*)>1) then raise exception 'DUPLICATE_VARIANT'; end if;
  for v_item in select value from jsonb_array_elements(p_items) loop
    if coalesce(v_item->>'variant_id','') !~* '^[0-9a-f-]{36}$' then raise exception 'INVALID_VARIANT'; end if;
    v_variant_id:=(v_item->>'variant_id')::uuid;
    if coalesce(v_item->>'quantity','') !~ '^[0-9]+$' then raise exception 'INVALID_QUANTITY'; end if;
    v_qty:=(v_item->>'quantity')::integer;
    if v_qty<1 or v_qty>20 then raise exception 'INVALID_QUANTITY'; end if;
    select * into v_variant from public.product_variants where id=v_variant_id and active=true for update;
    if not found or v_variant.stock<v_qty then raise exception 'INSUFFICIENT_STOCK'; end if;
    select * into v_product from public.products where id=v_variant.product_id and active=true for share;
    if not found then raise exception 'PRODUCT_UNAVAILABLE'; end if;
    v_subtotal:=v_subtotal+(v_product.price_irr*v_qty);
  end loop;
  insert into public.orders(user_id,address_snapshot,shipping_method,subtotal_irr,shipping_irr,total_irr,idempotency_key)
  values(v_user,jsonb_build_object('recipient_name',v_address.recipient_name,'phone',v_address.phone,'province',v_address.province,'city',v_address.city,'postal_code',v_address.postal_code,'address_line',v_address.address_line),p_shipping_method,v_subtotal,v_shipping,v_subtotal+v_shipping,p_idempotency_key)
  returning * into v_order;
  for v_item in select value from jsonb_array_elements(p_items) loop
    v_variant_id:=(v_item->>'variant_id')::uuid; v_qty:=(v_item->>'quantity')::integer;
    select * into v_variant from public.product_variants where id=v_variant_id;
    select * into v_product from public.products where id=v_variant.product_id;
    update public.product_variants set stock=stock-v_qty where id=v_variant.id;
    insert into public.order_items(order_id,variant_id,product_name,sku,size_eu,color,unit_price_irr,quantity)
    values(v_order.id,v_variant.id,v_product.name,v_variant.sku,v_variant.size_eu,v_variant.color,v_product.price_irr,v_qty);
  end loop;
  return jsonb_build_object('order_id',v_order.id,'order_number',v_order.order_number,'total_irr',v_order.total_irr,'status',v_order.status);
end $$;

-- Public catalog read; private customer data is owner-only. No client-side order writes.
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.newsletter_subscribers enable row level security;

-- Drop only STEP-owned policies; never remove policies belonging to other apps in this project.
drop policy if exists profiles_select_own_or_staff on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
drop policy if exists categories_public_read on public.categories;
drop policy if exists categories_staff_manage on public.categories;
drop policy if exists products_public_read on public.products;
drop policy if exists products_staff_manage on public.products;
drop policy if exists variants_public_read on public.product_variants;
drop policy if exists variants_staff_manage on public.product_variants;
drop policy if exists addresses_owner_manage on public.addresses;
drop policy if exists orders_owner_or_staff_read on public.orders;
drop policy if exists order_items_owner_or_staff_read on public.order_items;
drop policy if exists payments_owner_or_staff_read on public.payments;
drop policy if exists newsletter_staff_read on public.newsletter_subscribers;
-- Remove legacy Phase 3 policy names as well; PostgreSQL combines permissive policies with OR.
drop policy if exists "profiles read own or staff" on public.profiles;
drop policy if exists "profiles update own" on public.profiles;
drop policy if exists "categories public read active" on public.categories;
drop policy if exists "categories catalog staff manage" on public.categories;
drop policy if exists "products public read active" on public.products;
drop policy if exists "products catalog staff manage" on public.products;
drop policy if exists "variants public read active product" on public.product_variants;
drop policy if exists "variants catalog staff manage" on public.product_variants;
drop policy if exists "addresses own all" on public.addresses;
drop policy if exists "orders own read or staff" on public.orders;
drop policy if exists "order items own read or staff" on public.order_items;
drop policy if exists "payments own read or staff" on public.payments;
-- Remove the old checkout RPC; otherwise a client could bypass server-side shipping calculation.
drop function if exists public.create_order(uuid,jsonb,uuid);
create policy profiles_select_own_or_staff on public.profiles for select to authenticated using(id=auth.uid() or public.is_staff());
create policy profiles_update_own on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid() and role='customer');
create policy categories_public_read on public.categories for select to anon,authenticated using(active or public.is_staff());
create policy categories_staff_manage on public.categories for all to authenticated using(public.can_manage_catalog()) with check(public.can_manage_catalog());
create policy products_public_read on public.products for select to anon,authenticated using(active or public.is_staff());
create policy products_staff_manage on public.products for all to authenticated using(public.can_manage_catalog()) with check(public.can_manage_catalog());
create policy variants_public_read on public.product_variants for select to anon,authenticated using((active and exists(select 1 from public.products p where p.id=product_id and p.active)) or public.is_staff());
create policy variants_staff_manage on public.product_variants for all to authenticated using(public.can_manage_catalog()) with check(public.can_manage_catalog());
create policy addresses_owner_manage on public.addresses for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy orders_owner_or_staff_read on public.orders for select to authenticated using(user_id=auth.uid() or public.is_staff());
create policy order_items_owner_or_staff_read on public.order_items for select to authenticated using(exists(select 1 from public.orders o where o.id=order_id and (o.user_id=auth.uid() or public.is_staff())));
create policy payments_owner_or_staff_read on public.payments for select to authenticated using(exists(select 1 from public.orders o where o.id=order_id and (o.user_id=auth.uid() or public.is_staff())));
create policy newsletter_staff_read on public.newsletter_subscribers for select to authenticated using(public.is_staff());

revoke all on function public.create_order(uuid,jsonb,uuid,text) from public,anon;
grant execute on function public.create_order(uuid,jsonb,uuid,text) to authenticated;
grant execute on function public.is_staff() to anon,authenticated;
grant execute on function public.can_manage_catalog() to authenticated;
grant select on public.categories,public.products,public.product_variants to anon,authenticated;
grant insert,update,delete on public.categories,public.products,public.product_variants to authenticated;
grant select,update on public.profiles to authenticated;
grant select,insert,update,delete on public.addresses to authenticated;
grant select on public.orders,public.order_items,public.payments to authenticated;
grant select on public.newsletter_subscribers to authenticated;

-- Product images bucket. Upload/update/delete is restricted to catalog staff.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('step-products','step-products',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=true,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists step_product_images_public_read on storage.objects;
create policy step_product_images_public_read on storage.objects for select to anon,authenticated using(bucket_id='step-products');
drop policy if exists step_product_images_staff_insert on storage.objects;
create policy step_product_images_staff_insert on storage.objects for insert to authenticated with check(bucket_id='step-products' and public.can_manage_catalog());
drop policy if exists step_product_images_staff_update on storage.objects;
create policy step_product_images_staff_update on storage.objects for update to authenticated using(bucket_id='step-products' and public.can_manage_catalog()) with check(bucket_id='step-products' and public.can_manage_catalog());
drop policy if exists step_product_images_staff_delete on storage.objects;
create policy step_product_images_staff_delete on storage.objects for delete to authenticated using(bucket_id='step-products' and public.can_manage_catalog());

-- SECURITY: promote the first admin only after verifying the account's auth.users UUID.
-- update public.profiles set role='admin' where id='YOUR_AUTH_USER_UUID';

-- Newsletter subscription is public but accepts only validated email addresses.
create or replace function public.subscribe_newsletter(p_email text)
returns boolean language plpgsql security definer set search_path=public,pg_temp
as $$
declare v_email text:=lower(trim(p_email));
begin
  if length(v_email)>254 or v_email !~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$' then raise exception 'INVALID_EMAIL'; end if;
  insert into public.newsletter_subscribers(email) values(v_email) on conflict(email) do update set active=true;
  return true;
end $$;
revoke all on function public.subscribe_newsletter(text) from public;
grant execute on function public.subscribe_newsletter(text) to anon,authenticated;

-- Staff order workflow. Payment status is intentionally NOT editable from the admin browser.
create or replace function public.set_order_status(p_order_id uuid,p_status text)
returns boolean language plpgsql security definer set search_path=public,pg_temp
as $$
declare v_role public.app_role; v_current public.orders%rowtype;
begin
  select role into v_role from public.profiles where id=auth.uid();
  if v_role is null or v_role not in ('admin','manager','support') then raise exception 'FORBIDDEN'; end if;
  if p_status is null or p_status not in ('processing','shipped','delivered','cancelled') then raise exception 'INVALID_STATUS'; end if;
  select * into v_current from public.orders where id=p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if p_status='cancelled' then
    if v_current.status<>'pending' or v_current.payment_status<>'unpaid' then raise exception 'CANNOT_CANCEL_ORDER'; end if;
    update public.product_variants pv set stock=pv.stock+q.quantity
      from (select variant_id,sum(quantity)::integer as quantity from public.order_items where order_id=p_order_id and variant_id is not null group by variant_id) q
      where q.variant_id=pv.id;
  elsif p_status='processing' and v_current.status not in ('pending','paid') then raise exception 'INVALID_TRANSITION';
  elsif p_status='shipped' and v_current.status not in ('processing','shipped') then raise exception 'INVALID_TRANSITION';
  elsif p_status='delivered' and v_current.status not in ('shipped','delivered') then raise exception 'INVALID_TRANSITION';
  end if;
  update public.orders set status=p_status::public.order_status where id=p_order_id;
  return true;
end $$;
revoke all on function public.set_order_status(uuid,text) from public,anon;
grant execute on function public.set_order_status(uuid,text) to authenticated;

-- Atomic catalog create: product and all size/color variants are committed together.
create or replace function public.staff_create_product(p_product jsonb,p_variants jsonb)
returns uuid language plpgsql security definer set search_path=public,pg_temp
as $$
declare v_role public.app_role; v_product_id uuid; v_variant jsonb; v_price bigint; v_compare bigint;
begin
  select role into v_role from public.profiles where id=auth.uid();
  if v_role is null or v_role not in ('admin','manager','product_manager') then raise exception 'FORBIDDEN'; end if;
  if jsonb_typeof(p_product)<>'object' or jsonb_typeof(p_variants)<>'array' or jsonb_array_length(p_variants)<1 or jsonb_array_length(p_variants)>300 then raise exception 'INVALID_PRODUCT'; end if;
  v_price:=(p_product->>'price_irr')::bigint;
  v_compare:=nullif(p_product->>'compare_at_price_irr','')::bigint;
  if v_price<0 or (v_compare is not null and v_compare<v_price) then raise exception 'INVALID_PRICE'; end if;
  insert into public.products(name,slug,brand,description,category_id,price_irr,compare_at_price_irr,image_url,active,featured)
  values(trim(p_product->>'name'),p_product->>'slug',coalesce(p_product->>'brand',''),coalesce(p_product->>'description',''),nullif(p_product->>'category_id','')::uuid,v_price,v_compare,nullif(p_product->>'image_url',''),coalesce((p_product->>'active')::boolean,false),false)
  returning id into v_product_id;
  for v_variant in select value from jsonb_array_elements(p_variants) loop
    insert into public.product_variants(product_id,sku,size_eu,color,stock,active)
    values(v_product_id,v_variant->>'sku',(v_variant->>'size_eu')::integer,v_variant->>'color',(v_variant->>'stock')::integer,true);
  end loop;
  return v_product_id;
end $$;
revoke all on function public.staff_create_product(jsonb,jsonb) from public,anon;
grant execute on function public.staff_create_product(jsonb,jsonb) to authenticated;
