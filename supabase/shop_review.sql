-- DROPIC website admin: shop review
-- Run after admin_setup.sql in the Supabase SQL Editor. Safe to run again.
-- Needs approve_seller and reject_seller from the DROPIC app repository.

-- Shops whose owner submitted the details and is waiting for a decision.
-- The IBAN never leaves the database, only its last four characters do.
create or replace function public.dropic_admin_pending_shops()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.dropic_is_admin() then raise exception 'Not authorized'; end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'brand_id', s.brand_id,
      'shop_name', s.shop_name,
      'description', s.description,
      'logo_url', s.logo_url,
      'business_type', s.business_type,
      'legal_name', s.legal_name,
      'tax_id', s.tax_id,
      'street', s.street,
      'postal_code', s.postal_code,
      'city', s.city,
      'country', s.country,
      'contact_email', s.contact_email,
      'contact_phone', s.contact_phone,
      'account_email', u.email,
      'account_holder', s.account_holder,
      'iban_last4', s.iban_last4,
      'shipping_minor', s.shipping_minor,
      'currency', b.currency,
      'submitted_at', s.submitted_at
    ) order by s.submitted_at), '[]'::jsonb)
    from public.seller_accounts s
    join public.brands b on b.id = s.brand_id
    left join auth.users u on u.id = s.account_id
    where s.status = 'submitted' and b.status = 'pending'
  );
end;
$$;

-- Approves a waiting shop or returns it with a note that the seller reads in the app.
create or replace function public.dropic_admin_review_shop(p_brand_id text, p_approve boolean, p_note text default '')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_note text := btrim(coalesce(p_note, ''));
begin
  if not public.dropic_is_admin() then raise exception 'Not authorized'; end if;
  if p_approve is null then raise exception 'Decision required'; end if;
  -- Only waiting shops, so a suspended or already approved shop cannot be changed here.
  perform 1
    from public.seller_accounts s
    join public.brands b on b.id = s.brand_id
   where s.brand_id = p_brand_id and s.status = 'submitted' and b.status = 'pending'
     for update;
  if not found then raise exception 'Shop is not waiting for review'; end if;

  if p_approve then
    perform public.approve_seller(p_brand_id);
  else
    if v_note = '' or char_length(v_note) > 500 then raise exception 'Note required'; end if;
    perform public.reject_seller(p_brand_id, v_note);
  end if;
end;
$$;

revoke all on function public.dropic_admin_pending_shops() from public, anon;
revoke all on function public.dropic_admin_review_shop(text, boolean, text) from public, anon;
grant execute on function public.dropic_admin_pending_shops() to authenticated;
grant execute on function public.dropic_admin_review_shop(text, boolean, text) to authenticated;
