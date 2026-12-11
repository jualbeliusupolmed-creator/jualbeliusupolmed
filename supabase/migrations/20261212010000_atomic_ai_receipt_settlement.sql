-- Apply through the approved migration workflow before deploying the caller.
-- AI validation runs in the application; only the service role can settle.
-- Funds are accepted under the owner's AI receipt policy, not a bank callback.
create or replace function public.settle_ai_receipt_payment(
  p_payment_id uuid,
  p_receipt_hash text,
  p_receipt_nominal numeric,
  p_receipt_ref text default null
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  bill public.payments%rowtype;
  target_id uuid;
  affected integer;
  days integer;
  expected numeric;
  receipt_ref text := nullif(btrim(p_receipt_ref), '');
begin
  if p_receipt_hash is null or p_receipt_hash !~ '^[a-f0-9]{64}$'
     or p_receipt_nominal is null or p_receipt_nominal::text in ('NaN', 'Infinity', '-Infinity')
     or p_receipt_nominal <= 0 or length(receipt_ref) > 200 then
    raise exception using errcode = 'P0001', message = 'receipt_invalid';
  end if;

  select * into bill from public.payments where id = p_payment_id for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'payment_missing';
  end if;
  if bill.status = 'paid' then
    return jsonb_build_object('ok', true, 'already_paid', true);
  end if;
  if bill.status <> 'pending' or bill.status is null then
    raise exception using errcode = 'P0001', message = 'payment_not_pending';
  end if;
  expected := coalesce((bill.meta->>'final_amount')::numeric, bill.amount);
  if expected is null or expected::text in ('NaN', 'Infinity', '-Infinity')
     or expected <= 0 or expected <> trunc(expected) or p_receipt_nominal < expected then
    raise exception using errcode = 'P0001', message = 'receipt_amount_invalid';
  end if;

  -- Serialize different bills presenting the same image or reference. Fixed
  -- lock order keeps retries short and avoids cross-receipt deadlocks.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('receipt_hash:' || p_receipt_hash, 0));
  if receipt_ref is not null then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('receipt_ref:' || receipt_ref, 0));
  end if;
  if exists (select 1 from public.receipt_hashes where hash = p_receipt_hash)
     or (receipt_ref is not null and exists (
       select 1 from public.payments where status = 'paid' and meta->>'receipt_ref' = receipt_ref
     )) then
    raise exception using errcode = 'P0001', message = 'receipt_duplicate';
  end if;

  if bill.meta->>'unlock_wanted_id' is not null then
    target_id := (bill.meta->>'unlock_wanted_id')::uuid;
    if nullif(bill.meta->>'requester_wa', '') is null then
      raise exception using errcode = 'P0001', message = 'payment_target_invalid';
    end if;
    perform 1 from public.wanted_listings where id = target_id;
    if not found then
      raise exception using errcode = 'P0001', message = 'payment_target_missing';
    end if;
    insert into public.wanted_unlocks(wanted_id, unlocked_by_wa)
      values (target_id, bill.meta->>'requester_wa') on conflict do nothing;
  elsif bill.meta->>'wanted_id' is not null then
    target_id := (bill.meta->>'wanted_id')::uuid;
    update public.wanted_listings set status = 'active'
      where id = target_id and status in ('pending', 'active');
    get diagnostics affected = row_count;
    if affected <> 1 then
      raise exception using errcode = 'P0001', message = 'payment_target_invalid';
    end if;
  elsif bill.type = 'subscribe' then
    update public.seller_profiles set subscription_tier = 'pro',
      subscription_expires_at = now() + interval '30 days'
      where wa = bill.meta->>'wa';
    get diagnostics affected = row_count;
    if affected <> 1 then
      raise exception using errcode = 'P0001', message = 'payment_target_missing';
    end if;
  elsif bill.type in ('iklan', 'bump', 'featured', 'autobump', 'sold_fee', 'renewal', 'sponsored') then
    -- Do not revive a moderated or sold listing merely because a bill was paid.
    perform 1 from public.listings where id = bill.listing_id
      and ((bill.type = 'iklan' and status in ('pending', 'active'))
        or (bill.type in ('bump', 'featured', 'autobump', 'sponsored') and status = 'active')
        or (bill.type = 'renewal' and status in ('pending', 'active', 'expired'))
        or (bill.type = 'sold_fee' and status in ('pending', 'active', 'sold')))
      for update;
    if not found then
      raise exception using errcode = 'P0001', message = 'payment_target_invalid';
    end if;
    if bill.type in ('iklan', 'bump') then
      update public.listings set status = 'active', bumped_at = now() where id = bill.listing_id;
    elsif bill.type = 'featured' then
      days := greatest(1, least(30, coalesce((bill.meta->>'days')::integer, 1)));
      update public.listings set featured = true, featured_until = now() + days * interval '1 day',
        bumped_at = now() where id = bill.listing_id;
    elsif bill.type = 'autobump' then
      update public.listings set auto_bump_until = now() + interval '7 days', bumped_at = now()
        where id = bill.listing_id;
    elsif bill.type = 'sold_fee' then
      update public.listings set status = 'sold', stock = 0 where id = bill.listing_id;
    elsif bill.type = 'renewal' then
      days := greatest(1, least(365, coalesce((bill.meta->>'renew_days')::integer, 14)));
      update public.listings set status = 'active', expires_at = now() + days * interval '1 day',
        bumped_at = now() where id = bill.listing_id;
    elsif bill.type = 'sponsored' then
      days := greatest(1, least(30, coalesce((bill.meta->>'days')::integer, 1)));
      update public.listings set sponsored_until = now() + days * interval '1 day' where id = bill.listing_id;
    end if;
  else
    raise exception using errcode = 'P0001', message = 'payment_type_unsupported';
  end if;

  insert into public.receipt_hashes(hash, payment_id, amount)
    values (p_receipt_hash, bill.id, expected);
  update public.payments set status = 'paid', meta = coalesce(bill.meta, '{}'::jsonb) || jsonb_build_object(
    'verification_source', 'ai_receipt', 'receipt_review', 'auto_approved',
    'receipt_ref', receipt_ref, 'receipt_nominal', p_receipt_nominal,
    'receipt_hash', p_receipt_hash, 'paid_at', now(), 'fulfillment_status', 'completed'
  ) where id = bill.id;
  insert into public.admin_audit_events(action, target_id, metadata)
    values ('payment_ai_approved', bill.id::text, jsonb_build_object('type', bill.type, 'source', 'ai_receipt'));
  return jsonb_build_object('ok', true, 'already_paid', false);
end;
$$;

revoke all on function public.settle_ai_receipt_payment(uuid, text, numeric, text) from public, anon, authenticated;
grant execute on function public.settle_ai_receipt_payment(uuid, text, numeric, text) to service_role;

create index if not exists payments_paid_receipt_ref_idx
  on public.payments ((meta->>'receipt_ref'))
  where status = 'paid' and meta->>'receipt_ref' is not null;
