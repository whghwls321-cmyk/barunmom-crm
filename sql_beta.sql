-- 베타 테스트(몸 고민 길잡이) 12/30: 방문 수, 참여 신청, 레슨 신청, 의견. 새 표·새 함수만 만들고 기존 표는 건드리지 않음
create table if not exists public.beta_hits(day date not null, vid text not null, ev text not null, at timestamptz not null default now(), primary key(day,vid,ev));
create table if not exists public.beta_topics(day date not null, topic text not null, n int not null default 0, primary key(day,topic));
create table if not exists public.beta_people(id bigserial primary key, at timestamptz not null default now(), kind text not null,
  name text, phone text, way text, area text, msg text, ad boolean not null default false, done boolean not null default false);
create table if not exists public.beta_cfg(k text primary key, v text not null default '');
insert into public.beta_cfg(k) values('call'),('visit') on conflict do nothing;
update public.beta_cfg set v='30분 7만 원부터' where k='visit' and v='';
alter table public.beta_hits enable row level security;
alter table public.beta_topics enable row level security;
alter table public.beta_people enable row level security;
alter table public.beta_cfg enable row level security;
revoke all on public.beta_hits, public.beta_topics, public.beta_people, public.beta_cfg from anon, authenticated;

-- 방문 기록: 이름 없이 기기마다 만든 임의 번호로만 셈. 본 고민은 사람과 연결하지 않고 하루 합계로만 셈
create or replace function public.beta_hit(v text, e text, t text default null) returns void
language plpgsql security definer set search_path=public,extensions as $$
declare d date := (now() at time zone 'Asia/Seoul')::date;
begin
  if v is null or e is null or v !~ '^[a-z0-9]{16}$' or e not in ('open','answer','video','offer','tel') then return; end if;
  if (select count(*) from beta_hits where day=d) >= 20000 then return; end if;
  insert into beta_hits(day,vid,ev) values(d,v,e) on conflict do nothing;
  if e='answer' and t ~ '^[a-z0-9-]{2,20}$' and ((select count(*) from beta_topics where day=d)<200 or exists(select 1 from beta_topics where day=d and topic=t)) then
    insert into beta_topics(day,topic,n) values(d,t,1) on conflict(day,topic) do update set n=beta_topics.n+1;
  end if;
end $$;

create or replace function public.beta_send(k text, nm text default null, ph text default null, wy text default null, ar text default null, ms text default null, adok boolean default false) returns void
language plpgsql security definer set search_path=public,extensions as $$
declare p text := regexp_replace(coalesce(ph,''),'\D','','g'); n text := left(btrim(coalesce(nm,'')),20); m text := left(btrim(coalesce(ms,'')),500);
begin
  if k is null or k not in ('join','lesson','idea') then raise exception '다시 시도해 주세요.'; end if;
  if (select count(*) from beta_people where at>now()-interval '1 day')>=500 then raise exception '오늘은 신청이 많아 잠시 멈췄어요. 내일 다시 부탁드려요.'; end if;
  if k='idea' then
    if m='' then raise exception '의견을 한 글자라도 적어 주세요.'; end if;
    insert into beta_people(kind,msg) values('idea',m); return;
  end if;
  if n='' then raise exception '이름을 적어 주세요.'; end if;
  if p !~ '^01[0-9]{8,9}$' then raise exception '휴대폰 번호를 다시 확인해 주세요.'; end if;
  if k='lesson' and (wy is null or wy not in ('call','visit')) then raise exception '통화와 방문 중에 골라 주세요.'; end if;
  -- 같은 번호가 다시 보내도 덮어쓰지 않음(남이 번호를 알고 바꾸는 것 방지). 하루 3번까지만
  if (select count(*) from beta_people where phone=p and kind=k and at>now()-interval '1 day')>=3 then return; end if;
  insert into beta_people(kind,name,phone,way,area,msg,ad) values(k,n,p,case when k='lesson' then wy end,left(btrim(coalesce(ar,'')),40),nullif(m,''),coalesce(adok,false));
end $$;

create or replace function public.beta_price() returns jsonb language sql stable security definer set search_path=public as
$$ select jsonb_object_agg(k,v) from beta_cfg where k in ('call','visit') $$;

-- 아래는 대표(또는 봇 키)만
create or replace function public.beta_stats() returns jsonb language plpgsql stable security definer set search_path=public,extensions as $$
begin
  if (is_owner() or bot_ok()) is not true then raise exception '대표만 볼 수 있어요'; end if;
  return jsonb_build_object(
    'today',(now() at time zone 'Asia/Seoul')::date,
    'all',(select coalesce(jsonb_object_agg(ev,c),'{}') from (select ev,count(distinct vid) c from beta_hits group by ev) x),
    'back',(select count(*) from (select vid from beta_hits where ev='open' group by vid having count(*)>1) x),
    'days',(select coalesce(jsonb_agg(jsonb_build_object('d',day,'n',c) order by day),'[]') from (select day,count(*) c from beta_hits where ev='open' group by day order by day desc limit 14) x),
    'topics',(select coalesce(jsonb_agg(jsonb_build_object('t',topic,'n',c) order by c desc),'[]') from (select topic,sum(n) c from beta_topics group by topic order by 2 desc limit 10) x),
    'joins',(select count(distinct phone) from beta_people where kind='join'),
    'lessons',(select count(distinct phone) from beta_people where kind='lesson'),
    'people',(select coalesce(jsonb_agg(to_jsonb(p) order by p.at desc),'[]') from (select * from beta_people order by at desc limit 500) p),
    'price',beta_price());
end $$;
create or replace function public.beta_set(i bigint, dn boolean default null, del boolean default false) returns void language plpgsql security definer set search_path=public,extensions as $$
begin
  if (is_owner() or bot_ok()) is not true then raise exception '대표만 할 수 있어요'; end if;
  if del then delete from beta_people where id=i; else update beta_people set done=coalesce(dn,done) where id=i; end if;
end $$;
create or replace function public.beta_price_set(kk text, vv text) returns void language plpgsql security definer set search_path=public,extensions as $$
begin
  if is_owner() is not true then raise exception '대표만 할 수 있어요'; end if;
  update beta_cfg set v=left(btrim(coalesce(vv,'')),40) where k=kk;
end $$;
revoke all on function public.beta_hit(text,text,text), public.beta_send(text,text,text,text,text,text,boolean), public.beta_price(), public.beta_stats(), public.beta_set(bigint,boolean,boolean), public.beta_price_set(text,text) from public;
grant execute on function public.beta_hit(text,text,text), public.beta_send(text,text,text,text,text,text,boolean), public.beta_price(), public.beta_stats(), public.beta_set(bigint,boolean,boolean) to anon, authenticated;
grant execute on function public.beta_price_set(text,text) to authenticated;
