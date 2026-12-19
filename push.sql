-- 바른몸 CRM 레슨 푸시 알림 (회원 휴대폰 알림, 무료 Web Push)
-- 회원이 "레슨 알림 받기"를 누르면 구독 정보 저장 → 10분마다 발송기(GitHub Actions)가 push_due()로 보낼 목록을 받아 보냄.
-- 발송기는 요청 헤더 x-push-token 으로 인증(키 원문은 DB에 없음, 해시만).
create extension if not exists pgcrypto with schema extensions;
create table if not exists public.push_subs(endpoint text primary key, mid text not null, sub jsonb not null, ua text, at timestamptz default now(), fails int default 0);
create table if not exists public.push_sent(key text primary key, at timestamptz default now());
create table if not exists public.push_keys(id int primary key default 1 check(id=1), hash text not null, at timestamptz default now());
alter table public.push_subs enable row level security;
alter table public.push_sent enable row level security;
alter table public.push_keys enable row level security;
revoke all on public.push_subs, public.push_sent, public.push_keys from anon, authenticated;
insert into public.push_keys(id,hash) values(1,'f8c38c1f654a533e9a4e285b31b06b55ad71d03bfe0137b823ddb077153a4d1d') on conflict(id) do update set hash=excluded.hash, at=now();

-- 회원: 알림 켜기/끄기 (이름+휴대폰(+PIN) 확인은 member_view 그대로 사용)
create or replace function public.member_push(nm text, ph text, pin text, sub jsonb, on_ boolean default true, ua text default null) returns jsonb
language plpgsql security definer set search_path=public,extensions as $$
declare v text; ep text := sub->>'endpoint';
begin
  v := (member_view(nm,ph,pin))->>'mid';
  if v is null then raise exception '회원 확인 실패'; end if;
  if ep is null or ep !~ '^https://' then raise exception '알림 정보가 올바르지 않아요'; end if;
  if on_ then
    insert into push_subs(endpoint,mid,sub,ua) values(ep,v,sub,left(ua,200))
      on conflict(endpoint) do update set mid=excluded.mid, sub=excluded.sub, ua=excluded.ua, at=now(), fails=0;
  else delete from push_subs where endpoint=ep; end if;
  return jsonb_build_object('mid',v,'on',on_,'n',(select count(*) from push_subs where push_subs.mid=v));
end $$;

-- 직원: 알림 켠 회원 수·목록
create or replace function public.push_list() returns table(mid text, n bigint, last timestamptz) language sql stable security definer set search_path=public as
$$ select mid, count(*), max(at) from push_subs where is_staff() group by mid $$;

create or replace function public.push_ok() returns boolean language plpgsql stable security definer set search_path=public,extensions as $$
declare t text;
begin
  t := coalesce(nullif(current_setting('request.headers',true),''),'{}')::json->>'x-push-token';
  if t is null or length(t)<32 then return false; end if;
  return exists(select 1 from push_keys where id=1 and hash=encode(digest(t,'sha256'),'hex'));
end $$;

-- 발송기: 지금 보낼 알림 목록. settings/push {on(기본 켬), w:[24,6,3] 시간}
-- 한 예약에 대해 아직 안 보낸 가장 가까운 시점 하나만 보냄(늦게 잡은 예약에 3개가 한꺼번에 가지 않게).
create or replace function public.push_due() returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare cfg jsonb := coalesce((select data from docs where col='settings' and id='push'),'{}'::jsonb);
  ws int[]; res jsonb := '[]'::jsonb; r record; w int; k text;
begin
  if not push_ok() then raise exception 'push key required'; end if;
  if coalesce((cfg->>'on')::boolean,true) is not true then return res; end if;
  select coalesce(array_agg(x::int order by x::int),array[3,6,24]) into ws from jsonb_array_elements_text(cfg->'w') x;
  if ws is null or array_length(ws,1) is null then ws := array[3,6,24]; end if;
  for r in
    select s.id d, it->>'time' tm, coalesce(it->>'name',it->>'type','레슨') nm, it->>'type' ty, it->>'staff' st, b->>'m' mid,
           coalesce(b->>'id', (it->>'id')||':'||(b->>'m')) bid,
           ((s.id||' '||(it->>'time'))::timestamp at time zone 'Asia/Seoul') ts
    from docs s, jsonb_array_elements(s.data->'items') it, jsonb_array_elements(coalesce(it->'bk','[]'::jsonb)) b
    where s.col='sched' and s.id ~ '^\d{4}-\d{2}-\d{2}$' and s.id between to_char((now() at time zone 'Asia/Seoul')::date,'YYYY-MM-DD') and to_char((now() at time zone 'Asia/Seoul')::date+2,'YYYY-MM-DD')
      and coalesce(it->>'time','') ~ '^\d{1,2}:\d{2}$' and coalesce((it->>'cx')::boolean,false)=false and coalesce(b->>'st','예약')='예약'
      and exists(select 1 from push_subs p where p.mid=b->>'m')
  loop
    continue when r.ts<=now();
    w := null;
    foreach w in array ws loop exit when now() >= r.ts - make_interval(hours=>w); end loop;
    continue when now() < r.ts - make_interval(hours=>w);
    k := r.bid||':'||w;
    continue when exists(select 1 from push_sent where key=k);
    res := res || jsonb_build_object('key',k,'all',(select jsonb_agg(r.bid||':'||x) from unnest(ws) x where x>=w),'w',w,'d',r.d,'tm',r.tm,'ts',r.ts,'name',r.nm,'type',r.ty,
      'staff',(select data->>'name' from docs where col='staff' and id=r.st),
      'member',(select data->>'name' from docs where col='members' and id=r.mid),
      'center',(select data->>'name' from docs where col='settings' and id='center'),
      'subs',(select jsonb_agg(sub) from push_subs p where p.mid=r.mid));
  end loop;
  return res;
end $$;

-- 발송기: 보낸 것 기록, 죽은 구독 지우기
create or replace function public.push_mark(keys text[], dead text[] default '{}') returns void language plpgsql security definer set search_path=public,extensions as $$
begin
  if not push_ok() then raise exception 'push key required'; end if;
  insert into push_sent(key) select unnest(keys) on conflict do nothing;
  delete from push_subs where endpoint = any(dead);
  delete from push_sent where at < now()-interval '7 days';
end $$;

revoke all on function public.member_push(text,text,text,jsonb,boolean,text), public.push_list(), public.push_ok(), public.push_due(), public.push_mark(text[],text[]) from public;
grant execute on function public.member_push(text,text,text,jsonb,boolean,text) to anon, authenticated;
grant execute on function public.push_list() to authenticated;
grant execute on function public.push_due(), public.push_mark(text[],text[]) to anon, authenticated;
