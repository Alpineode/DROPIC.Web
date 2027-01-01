-- DROPIC website admin setup
-- Run this script in Supabase SQL Editor after the migrations of the app repository. It does not expose the service role key.
-- First apply services/api/ops/admin_access.sql in Alpineode/DROPIC.
-- Never replace its UUID + MFA check with an email check.
begin;
do $$
begin
  if to_regclass('dropic_private.admins') is null or to_regprocedure('public.dropic_is_admin()') is null then
    raise exception 'Install admin_access.sql first';
  end if;
end $$;

-- Reports use open, in_progress and done.
alter table public.reports drop constraint if exists reports_status_check;
alter table public.reports
  add constraint reports_status_check
  check (status = any (array['open'::text, 'in_progress'::text, 'done'::text]));

create or replace function public.dropic_admin_overview()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_users bigint := 0;
  v_reports bigint := 0;
  v_open bigint := 0;
  v_rows jsonb := '[]'::jsonb;
begin
  if not public.dropic_is_admin() then
    raise exception 'Not authorized';
  end if;
  select count(*) into v_users from auth.users;
  -- Reports about chat messages are private and have their own logged functions, see the app repository.
  select count(*) into v_reports from public.reports where kind <> 'message';
  select count(*) into v_open from public.reports where status <> 'done' and kind <> 'message';

  select coalesce(
    jsonb_agg(
      to_jsonb(r) ||
      jsonb_build_object(
        'reporter_email', u.email,
        'target_name', coalesce(b.name, p.name, ip.title, r.target_id),
        'shop_name', coalesce(b.name, pb.name, ib.name),
        'target_kind', r.kind
      )
      order by r.created_at desc
    ), '[]'::jsonb
  )
  into v_rows
  from (select * from public.reports where kind <> 'message' order by created_at desc limit 250) r
  left join auth.users u on u.id = r.account_id
  left join public.brands b on b.id = r.target_id
  left join public.products p on p.id = r.target_id
  left join public.brands pb on pb.id = p.brand_id
  left join public.inspiration_posts ip on ip.id = r.target_id
  left join public.brands ib on ib.id = ip.brand_id;

  return jsonb_build_object(
    'user_count',v_users,
    'report_count',v_reports,
    'open_report_count',v_open,
    'reports',v_rows
  );
end;
$$;

create or replace function public.dropic_admin_set_report_status(p_report_id text,p_status text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.dropic_is_admin() then raise exception 'Not authorized'; end if;
  if p_status not in ('open','in_progress','done') then raise exception 'Invalid status'; end if;
  update public.reports set status = p_status where id::text = p_report_id and kind <> 'message';
  if not found then return false; end if;
  perform public.log_moderation(p_report_id::bigint, 'status', p_status);
  return true;
end;
$$;

revoke all on function public.dropic_admin_overview() from public, anon;
revoke all on function public.dropic_admin_set_report_status(text,text) from public, anon;
grant execute on function public.dropic_admin_overview() to authenticated;
grant execute on function public.dropic_admin_set_report_status(text,text) to authenticated;

commit;
