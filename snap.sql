-- 바른몸 CRM: 매일 0시(KST) 전체 스냅샷 + 대표 전용 되돌리기 + 직원 자기 급여만 읽기
create table if not exists public.snap(id bigserial primary key, at timestamptz not null default now(), day date not null, kind text not null default 'daily', n int, data jsonb not null);
create index if not exists snap_day on public.snap(day desc, at desc);
alter table public.snap enable row level security;
revoke all on public.snap from anon, authenticated;

create or replace function public.take_snap(k text default 'daily') returns bigint language plpgsql security definer set search_path=public as $$
declare r bigint; begin
  insert into snap(day,kind,n,data)
    select (now() at time zone 'Asia/Seoul')::date, k, count(*), coalesce(jsonb_agg(jsonb_build_array(col,id,data)),'[]'::jsonb)
    from docs where col not in ('pw','staffself','botlog')
  returning id into r;
  delete from snap where kind='daily' and day < (now() at time zone 'Asia/Seoul')::date - 14;
  delete from snap where kind<>'daily' and id not in (select id from snap where kind<>'daily' order by at desc limit 5);
  return r; end $$;

create or replace function public.snap_list() returns table(id bigint, at timestamptz, day date, kind text, n int) language sql stable security definer set search_path=public as $$
  select id, at, day, kind, n from snap where is_owner() order by at desc $$;

create or replace function public.snap_restore(sid bigint) returns jsonb language plpgsql security definer set search_path=public as $$
declare d jsonb; pre bigint; del int; up int; begin
  if not is_owner() then raise exception '대표만 할 수 있어요'; end if;
  select data into d from snap where id=sid; if d is null then raise exception '백업을 찾을 수 없어요'; end if;
  pre := take_snap('before-restore');
  create temp table _s(col text, id text, data jsonb) on commit drop;
  insert into _s select e->>0, e->>1, e->2 from jsonb_array_elements(d) e;
  delete from docs t where t.col not in ('pw','staffself','botlog') and not exists(select 1 from _s where _s.col=t.col and _s.id=t.id);
  get diagnostics del = row_count;
  insert into docs(col,id,data) select col,id,data from _s
    on conflict (col,id) do update set data=excluded.data where docs.data is distinct from excluded.data;
  get diagnostics up = row_count;
  return jsonb_build_object('before',pre,'deleted',del,'changed',up); end $$;

revoke all on function public.take_snap(text) from public, anon, authenticated;
grant execute on function public.snap_list(), public.snap_restore(bigint) to authenticated;

-- 직원은 대표가 확정한 자기 급여 명세서만 읽기
create or replace function public.my_staff_id() returns text language sql stable security definer set search_path=public as $$
  select staff_id from accounts where uid=auth.uid() and coalesce(active,true) limit 1 $$;
grant execute on function public.my_staff_id() to authenticated;
drop policy if exists docs_r on public.docs;
create policy docs_r on public.docs for select to authenticated
  using (is_staff() and (col not in ('payroll','paycfg') or is_owner()
    or (col='payroll' and data->>'staff'=my_staff_id() and coalesce((data->>'done')::boolean,false))));

create extension if not exists pg_cron;
select cron.unschedule('bm-snap') where exists(select 1 from cron.job where jobname='bm-snap');
select cron.schedule('bm-snap','0 15 * * *', $$select public.take_snap('daily')$$);
select public.take_snap('daily');
