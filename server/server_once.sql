-- 바른몸 CRM 서버 저장 함수(12/29 실행함): 봇이 오늘 이후 예약 저장, 이용권·결제 새로 넣기(덮어쓰기·삭제 불가)
-- 바디코디 10분 자동 실행(cron bodycodi-sync)은 껐음: 바디코디 서버가 자동 수집을 금지한다고 답함

create or replace function public.bot_put_sched(c text, i text, d jsonb) returns void
language plpgsql security definer set search_path=public,extensions as $$
begin
  if not bot_ok() then raise exception 'bot key required'; end if;
  if not ((c='sched' and i ~ '^\d{4}-\d{2}-\d{2}$' and i >= to_char(now() at time zone 'Asia/Seoul','YYYY-MM-DD')) or (c='settings' and i='gcok')) then raise exception 'not allowed'; end if;
  insert into docs(col,id,data) values(c,i,d) on conflict(col,id) do update set data=excluded.data;
end $$;
revoke all on function public.bot_put_sched(text,text,jsonb) from public;
grant execute on function public.bot_put_sched(text,text,jsonb) to anon, authenticated;

-- 12/28 대표: 이용권·결제도 크롬 없이 서버에서 등록(봇 전용, 새로 넣기만, 기존 기록 덮어쓰기·삭제 불가, 기록 남김)
create or replace function public.bot_add_sale(pid text, pay_id text, pass jsonb, pay jsonb) returns void
language plpgsql security definer set search_path=public,extensions as $$
declare mid text := pass->>'mid';
begin
  if not bot_ok() then raise exception 'bot key required'; end if;
  if pid !~ '^bot_[A-Za-z0-9_]{4,40}$' or pay_id !~ '^bot_[A-Za-z0-9_]{4,40}$' then raise exception 'bad id'; end if;
  if mid is null or not exists(select 1 from docs where col='members' and id=mid) then raise exception 'no member'; end if;
  if pay->>'mid' is distinct from mid or pay->>'pid' is distinct from pid then raise exception 'pay must match pass'; end if;
  if coalesce((pass->>'total')::int,0) not between 1 and 200 then raise exception 'bad total'; end if;
  if coalesce((pay->>'amount')::bigint,-1) not between 0 and 20000000 then raise exception 'bad amount'; end if;
  if exists(select 1 from docs where (col='passes' and id=pid) or (col='pays' and id=pay_id)) then raise exception 'already exists'; end if;
  insert into docs(col,id,data) values('passes',pid,pass||jsonb_build_object('by','봇','botAt',now()));
  insert into docs(col,id,data) values('pays',pay_id,pay||jsonb_build_object('by','봇','botAt',now()));
  insert into docs(col,id,data) values('botlog','sale_'||pid,jsonb_build_object('at',now(),'pid',pid,'pay',pay_id,'mid',mid,'item',pass->>'name','amount',pay->'amount'));
end $$;
revoke all on function public.bot_add_sale(text,text,jsonb,jsonb) from public;
grant execute on function public.bot_add_sale(text,text,jsonb,jsonb) to anon, authenticated;

-- 연동 함수(service_role)가 CRM 자료를 읽고 넣을 수 있게(삭제 권한 없음)
grant usage on schema public to service_role;
grant select, insert, update on public.docs to service_role;
grant select on public.bot_keys to service_role;
