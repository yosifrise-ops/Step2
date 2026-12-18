-- STEP: prevent fulfillment transitions before verified payment.
-- Draft only: reconcile the live migration history and test in an isolated database
-- before applying this migration anywhere. Do not rerun schema.sql on the live project.

create or replace function public.set_order_status(p_order_id uuid,p_status text)
returns boolean language plpgsql security definer set search_path=public,pg_temp
as $$
declare
  v_role public.app_role;
  v_current public.orders%rowtype;
begin
  select role into v_role
  from public.profiles
  where id=auth.uid();

  if v_role is null or v_role not in ('admin','manager','support') then
    raise exception 'FORBIDDEN';
  end if;

  if p_status is null or p_status not in ('processing','shipped','delivered','cancelled') then
    raise exception 'INVALID_STATUS';
  end if;

  select * into v_current
  from public.orders
  where id=p_order_id
  for update;

  if not found then
    raise exception 'ORDER_NOT_FOUND';
  end if;

  -- Never allow fulfillment while payment is unpaid, pending, failed or refunded.
  if p_status in ('processing','shipped','delivered')
     and v_current.payment_status <> 'paid' then
    raise exception 'PAYMENT_NOT_CONFIRMED';
  end if;

  if p_status='cancelled' then
    if v_current.status<>'pending' or v_current.payment_status<>'unpaid' then
      raise exception 'CANNOT_CANCEL_ORDER';
    end if;

    update public.product_variants pv
    set stock=pv.stock+q.quantity
    from (
      select variant_id,sum(quantity)::integer as quantity
      from public.order_items
      where order_id=p_order_id and variant_id is not null
      group by variant_id
    ) q
    where q.variant_id=pv.id;

  elsif p_status='processing' and v_current.status not in ('pending','paid') then
    raise exception 'INVALID_TRANSITION';
  elsif p_status='shipped' and v_current.status <> 'processing' then
    raise exception 'INVALID_TRANSITION';
  elsif p_status='delivered' and v_current.status <> 'shipped' then
    raise exception 'INVALID_TRANSITION';
  end if;

  update public.orders
  set status=p_status::public.order_status
  where id=p_order_id;

  return true;
end
$$;

revoke all on function public.set_order_status(uuid,text) from public,anon;
grant execute on function public.set_order_status(uuid,text) to authenticated;
