-- DROPIC website admin setup
-- Run this script in Supabase SQL Editor. It does not expose the service role key.
create or replace function public.dropic_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select lower(coalesce(auth.jwt() ->> 'email','')) = 'jurihrovat@icloud.com'
$$;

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
  v_status_col text;
begin
  if not public.dropic_is_admin() then
    raise exception 'Not authorized';
  end if;
  select count(*) into v_users from auth.users;
  if to_regclass('public.reports') is not null then
    execute 'select count(*) from public.reports' into v_reports;
    select column_name into v_status_col
      from information_schema.columns
      where table_schema='public' and table_name='reports'
        and column_name in ('status','state')
      order by case column_name when 'status' then 1 else 2 end limit 1;
    if v_status_col is not null then
      execute format('select count(*) from public.reports where lower(coalesce(%I::text, ''''open'''')) not in (''''resolved'''',''''closed'''',''''done'''',''''erledigt'''')',v_status_col) into v_open;
    else
      v_open := v_reports;
    end if;
    execute 'select coalesce(jsonb_agg(to_jsonb(x) order by to_jsonb(x)->>''created_at'' desc), ''[]''::jsonb) from (select * from public.reports limit 250) x' into v_rows;
  end if;
  return jsonb_build_object('user_count',v_users,'report_count',v_reports,'open_report_count',v_open,'reports',v_rows);
end;
$$;

create or replace function public.dropic_admin_set_report_status(p_report_id text,p_status text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status_col text;
  v_id_type text;
begin
  if not public.dropic_is_admin() then raise exception 'Not authorized'; end if;
  if p_status not in ('open','in_review','resolved') then raise exception 'Invalid status'; end if;
  select column_name into v_status_col
    from information_schema.columns
    where table_schema='public' and table_name='reports'
      and column_name in ('status','state')
    order by case column_name when 'status' then 1 else 2 end limit 1;
  if v_status_col is null then raise exception 'Reports table has no status or state column'; end if;
  select data_type into v_id_type from information_schema.columns
    where table_schema='public' and table_name='reports' and column_name='id';
  if v_id_type='uuid' then
    execute format('update public.reports set %I=$1 where id=$2::uuid',v_status_col) using p_status,p_report_id;
  else
    execute format('update public.reports set %I=$1 where id::text=$2',v_status_col) using p_status,p_report_id;
  end if;
  return found;
end;
$$;

revoke all on function public.dropic_admin_overview() from public, anon;
revoke all on function public.dropic_admin_set_report_status(text,text) from public, anon;
grant execute on function public.dropic_admin_overview() to authenticated;
grant execute on function public.dropic_admin_set_report_status(text,text) to authenticated;
