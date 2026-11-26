-- 2026-11-26: preturi de transport pe metoda (easybox 15, curier 25, sediu 0). Aceeasi functie, doar transportul difera.
create or replace function public.create_secure_order(p_customer jsonb,p_items jsonb,p_user_id uuid,
  p_token_hash text,p_expected_total bigint default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare p public.products%rowtype; o public.orders%rowtype; item jsonb; lines jsonb := '[]';
  qty integer; cents bigint; total bigint := 0; shipping bigint; oid uuid := gen_random_uuid();
begin
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 99
    or p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then raise exception 'Invalid order' using errcode='22023'; end if;
  if p_customer->>'payment_method' not in ('card','transfer','ramburs')
    or p_customer->>'shipping_method' not in ('sediu','sameday','easybox')
    or p_customer->>'payment_method' is null or p_customer->>'shipping_method' is null
    then raise exception 'Invalid order method' using errcode='22023'; end if;
  -- Transport: sediu 0, easybox 15 lei, curier SameDay 25 lei (metodele sunt validate mai sus).
  shipping := case p_customer->>'shipping_method' when 'sediu' then 0 when 'easybox' then 1500 else 2500 end;
  if (select count(distinct (x->>'id')::uuid) from jsonb_array_elements(p_items) x) <> jsonb_array_length(p_items)
    then raise exception 'Duplicate product' using errcode='22023'; end if;
  -- Lock rows in a deterministic order and read current catalog values atomically.
  -- This validates available stock; it is not an inventory reservation system.
  for item in select x from jsonb_array_elements(p_items) x order by x->>'id' loop
    if jsonb_typeof(item->'quantity') is distinct from 'number' or (item->>'quantity') !~ '^[0-9]+$'
      then raise exception 'Invalid quantity' using errcode='22023'; end if;
    qty := (item->>'quantity')::integer;
    if qty not between 1 and 999 then raise exception 'Invalid quantity' using errcode='22023'; end if;
    select * into p from public.products where id=(item->>'id')::uuid for update;
    if not found or p.is_active is distinct from true or p.stock is null or p.stock < qty
      then raise exception 'Product unavailable' using errcode='22023'; end if;
    if coalesce(p.sale_price,p.price) is null or coalesce(p.sale_price,p.price) < 0
      then raise exception 'Invalid catalog price' using errcode='22023'; end if;
    cents := round(coalesce(p.sale_price,p.price)::numeric * 100);
    if cents > 99999999 then raise exception 'Price exceeds limit' using errcode='22023'; end if;
    total := total + cents * qty;
    lines := lines || jsonb_build_array(jsonb_build_object('product_id',p.id,'product_name',p.name,
      'quantity',qty,'unit_price',cents::numeric/100,'total_price',(cents*qty)::numeric/100));
  end loop;
  total := total + shipping;
  if total not between 1 and 99999999 or (p_expected_total is not null and total <> p_expected_total)
    then raise exception 'Order total changed' using errcode='22023'; end if;
  -- Typed record supports existing enum or text columns without replacing them.
  select * into o from jsonb_populate_record(null::public.orders,p_customer || jsonb_build_object(
    'id',oid,'order_number','ORD-'||oid::text,'user_id',p_user_id,'status','pending','payment_status','pending',
    'total_amount',total::numeric/100,'shipping_cost',shipping::numeric/100));
  insert into public.orders(id,order_number,user_id,billing,customer_name,customer_email,customer_phone,
    shipping_address,total_amount,status,payment_status,payment_method,shipping_method,shipping_cost,notes)
  values(o.id,o.order_number,o.user_id,o.billing,o.customer_name,o.customer_email,o.customer_phone,
    o.shipping_address,o.total_amount,o.status,o.payment_status,o.payment_method,o.shipping_method,o.shipping_cost,o.notes);
  for item in select x from jsonb_array_elements(lines) x loop
    insert into public.order_items(order_id,product_id,product_name,quantity,unit_price,total_price)
    values(oid,(item->>'product_id')::uuid,item->>'product_name',(item->>'quantity')::integer,
      (item->>'unit_price')::numeric,(item->>'total_price')::numeric);
  end loop;
  insert into public.order_security(order_id,token_hash,amount_cents) values(oid,p_token_hash,total);
  return jsonb_build_object('orderId',oid,'orderNumber',o.order_number,'total',total::numeric/100);
end $$;
revoke all on function public.create_secure_order(jsonb,jsonb,uuid,text,bigint) from public,anon,authenticated;
grant execute on function public.create_secure_order(jsonb,jsonb,uuid,text,bigint) to service_role;
