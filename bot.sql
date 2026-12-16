-- 바른몸 CRM: 백업·설문 연동용 봇 키 (대표가 앱에서 만든 키의 해시만 저장)
-- 봇은 요청 헤더 x-bot-token 으로 키를 보냄. 키 원문은 DB에 없음.
create extension if not exists pgcrypto with schema extensions;
create table if not exists public.bot_keys(id int primary key default 1 check(id=1), hash text not null, at timestamptz default now());
alter table public.bot_keys enable row level security;
revoke all on public.bot_keys from anon, authenticated;

create or replace function public.set_bot_token(tok text) returns void language plpgsql security definer set search_path=public,extensions as $$
begin
  if not is_owner() then raise exception '대표만 바꿀 수 있어요'; end if;
  if tok is null or length(tok)<32 then raise exception '키가 너무 짧아요'; end if;
  insert into bot_keys(id,hash) values(1,encode(digest(tok,'sha256'),'hex'))
    on conflict(id) do update set hash=excluded.hash, at=now();
end $$;

create or replace function public.bot_status() returns timestamptz language sql stable security definer set search_path=public,extensions as
$$ select case when is_owner() then (select at from bot_keys where id=1) end $$;

create or replace function public.bot_ok() returns boolean language plpgsql stable security definer set search_path=public,extensions as $$
declare t text;
begin
  t := coalesce(nullif(current_setting('request.headers',true),''),'{}')::json->>'x-bot-token';
  if t is null or length(t)<32 then return false; end if;
  return exists(select 1 from bot_keys where id=1 and hash=encode(digest(t,'sha256'),'hex'));
end $$;

create or replace function public.bot_dump(cols text[] default null) returns table(col text, id text, data jsonb)
language plpgsql stable security definer set search_path=public,extensions as $$
begin
  if not bot_ok() then raise exception 'bot key required'; end if;
  return query select d.col, d.id, d.data from docs d where cols is null or d.col = any(cols);
end $$;

create or replace function public.bot_put(c text, i text, d jsonb) returns void
language plpgsql security definer set search_path=public,extensions as $$
begin
  if not bot_ok() then raise exception 'bot key required'; end if;
  if c not in ('leads','surveys','botlog') then raise exception 'not allowed'; end if;
  insert into docs(col,id,data) values(c,i,d) on conflict(col,id) do update set data=excluded.data;
end $$;

revoke all on function public.set_bot_token(text), public.bot_status(), public.bot_ok(), public.bot_dump(text[]), public.bot_put(text,text,jsonb) from public;
grant execute on function public.set_bot_token(text), public.bot_status() to authenticated;
grant execute on function public.bot_dump(text[]), public.bot_put(text,text,jsonb) to anon, authenticated;
