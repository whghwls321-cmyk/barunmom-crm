-- 바른몸 CRM 12/20: 회원 화면 환불 요청 + 포인트 내역
-- 1) 회원이 자기 이용권에 환불 요청을 남김 (본인 확인은 member_view와 같은 방식). 금액 계산은 앱(전자계약서 환불 규정)에서, 서버는 요청만 기록.
create or replace function public.member_refund_req(nm text, ph text, pin text, pid text, amt numeric, reason text default null, calc jsonb default null) returns jsonb
language plpgsql security definer set search_path=public,extensions as $$
declare v text; p jsonb; r jsonb; now_k timestamp := now() at time zone 'Asia/Seoul';
begin
  v := (member_view(nm,ph,pin))->>'mid';
  if v is null then raise exception '회원 확인 실패'; end if;
  select data into p from docs where col='passes' and id=pid for update;
  if p is null or p->>'mid' is distinct from v then raise exception '본인 이용권이 아니에요.'; end if;
  if coalesce(p->>'refunded','')<>'' then raise exception '이미 환불된 이용권이에요.'; end if;
  if exists(select 1 from jsonb_array_elements(coalesce(p->'rfq','[]'::jsonb)) x where x->>'st'='대기') then
    raise exception '이미 환불 요청이 접수돼 있어요. 센터에서 곧 연락드려요.'; end if;
  if calc is not null and length(calc::text)>2000 then calc := null; end if;
  r := jsonb_build_object('at',to_char(now_k,'YYYY-MM-DD HH24:MI'),'d',to_char(now_k,'YYYY-MM-DD'),'amt',greatest(0,round(coalesce(amt,0))),
       'r',left(coalesce(reason,''),300),'st','대기','by','회원 앱','calc',calc);
  update docs set data = jsonb_set(jsonb_set(data,'{rfq}',coalesce(data->'rfq','[]'::jsonb)||r),'{log}',
      coalesce(data->'log','[]'::jsonb)||jsonb_build_object('at',to_char(now_k,'YYYY-MM-DD HH24:MI'),'by','회원 앱','t','환불 요청 (예상 '||to_char(greatest(0,round(coalesce(amt,0))),'FM999,999,999')||'원)'))
    where col='passes' and id=pid;
  return r;
end $$;
revoke all on function public.member_refund_req(text,text,text,text,numeric,text,jsonb) from public;
grant execute on function public.member_refund_req(text,text,text,text,numeric,text,jsonb) to anon, authenticated;

-- 2) 포인트 내역: member_refs가 포인트 기록(plog 중 n 있는 것)도 같이 돌려줌 → 회원이 포인트 숫자를 누르면 왜 그 금액인지 보임
create or replace function public.member_refs(nm text, ph text, pin text default null) returns jsonb
language plpgsql stable security definer set search_path=public,extensions as $$
declare cfg jsonb := member_cfg(); d text := regexp_replace(coalesce(ph,''),'\D','','g'); n text := regexp_replace(coalesce(nm,''),'\s','','g');
  mids text[]; mid text; m jsonb; ph_hash text; rc jsonb;
begin
  if coalesce((cfg->>'on')::boolean,false) is not true then return null; end if;
  if (select count(*) from member_tries where key=d and not ok and at>now()-interval '10 minutes')>=5 then return null; end if;
  select array_agg(id) into mids from docs where col='members' and regexp_replace(coalesce(data->>'name',''),'\s','','g')=n
     and regexp_replace(coalesce(data->>'phone',''),'\D','','g')=d and length(d)>=10 and coalesce((data->>'deleted')::boolean,false)=false;
  if mids is null or array_length(mids,1)<>1 then return null; end if;
  mid := mids[1];
  if coalesce((cfg->>'pin')::boolean,false) then
    select hash into ph_hash from member_pins where member_pins.mid=member_refs.mid;
    if ph_hash is null or pin is null or ph_hash<>encode(digest(mid||':'||pin,'sha256'),'hex') then return null; end if;
  end if;
  select data into m from docs where col='members' and id=mid;
  select data into rc from docs where col='settings' and id='refpt';
  return jsonb_build_object('sum',coalesce(m->'refSum','[]'::jsonb),'points',m->'points','cfg',coalesce(rc,'{}'::jsonb),
    'peer',(select data from docs where col='settings' and id='peer'),
    'plog',(select coalesce(jsonb_agg(jsonb_build_object('d',x->'d','n',x->'n','r',x->'r')),'[]'::jsonb) from jsonb_array_elements(coalesce(m->'plog','[]'::jsonb)) x where x ? 'n'));
end $$;
revoke all on function public.member_refs(text,text,text) from public;
grant execute on function public.member_refs(text,text,text) to anon, authenticated;
