-- STEP transactional email idempotency ledger.
-- Apply only after confirming the existing STEP schema is present.
create table if not exists public.email_delivery_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  event_type text not null check (event_type in ('order_confirmation')),
  status text not null check (status in ('sending','sent','failed')),
  attempts integer not null default 1 check (attempts > 0),
  provider_message_id text,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (order_id, event_type)
);

alter table public.email_delivery_events enable row level security;
revoke all on table public.email_delivery_events from public, anon, authenticated;
grant all on table public.email_delivery_events to service_role;

create or replace function public.touch_email_delivery_event()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists email_delivery_events_updated_at on public.email_delivery_events;
create trigger email_delivery_events_updated_at
before update on public.email_delivery_events
for each row execute function public.touch_email_delivery_event();
