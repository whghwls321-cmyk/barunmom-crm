-- 비밀번호 찾기 (12/26): 직원=새 비밀번호 신청 → 대표 수락하면 바뀜, 회원=PIN 초기화 신청 → 대표 수락하면 새로 정함
-- 비밀번호 원문은 저장하지 않음(bcrypt 해시만). 신청자 화면의 확인번호 4자리와 대표 화면의 번호가 같을 때만 수락.
create table if not exists public.pw_req(key text primary key, kind text not null, name text, phone text, hash text, code text not null, at timestamptz not null default now());
alter table public.pw_req enable row level security;
revoke all on public.pw_req from anon, authenticated;

create or replace function public.pw_request(p_kind text, p_phone text, p_name text default null, p_new text default null) returns jsonb
language plpgsql security definer set search_path=public,extensions as $$
declare d text := regexp_replace(coalesce(p_phone,''),'\D','','g'); n text := regexp_replace(coalesce(p_name,''),'\s','','g');
  c text := lpad((floor(random()*10000))::int::text,4,'0'); a record; mids text[];
begin
  if length(d)<10 then raise exception '휴대폰 번호를 확인해 주세요.'; end if;
  delete from pw_req where at<now()-interval '1 day';
  if (select count(*) from pw_req where at>now()-interval '1 hour')>=30 then raise exception '신청이 너무 많아요. 잠시 뒤 다시 해 주세요.'; end if;
  if p_kind='staff' then
    if length(coalesce(p_new,''))<6 or octet_length(p_new)>72 then raise exception '새 비밀번호는 6자 이상으로 정해 주세요.'; end if;
    select uid,name,phone into a from accounts where phone=d and active and role<>'대표' limit 1;
    if a.uid is not null then
      insert into pw_req(key,kind,name,phone,hash,code) values('st:'||a.uid,'staff',a.name,a.phone,crypt(p_new,gen_salt('bf',10)),c)
        on conflict(key) do update set hash=excluded.hash, code=excluded.code, at=now();
    end if;
  elsif p_kind='member' then
    select array_agg(id) into mids from docs where col='members' and regexp_replace(coalesce(data->>'name',''),'\s','','g')=n
      and regexp_replace(coalesce(data->>'phone',''),'\D','','g')=d and coalesce((data->>'deleted')::boolean,false)=false;
    if array_length(mids,1)=1 then
      insert into pw_req(key,kind,name,phone,code) values('mb:'||mids[1],'member',n,d,c)
        on conflict(key) do update set code=excluded.code, at=now();
    end if;
  else raise exception '잘못된 신청이에요.'; end if;
  return jsonb_build_object('ok',true,'code',c); -- 등록된 번호인지는 알려 주지 않음
end $$;

create or replace function public.pw_req_list() returns table(key text, kind text, name text, phone text, code text, at timestamptz)
language sql stable security definer set search_path=public as
$$ select r.key,r.kind,r.name,r.phone,r.code,r.at from pw_req r where is_owner() and r.at>now()-interval '1 day' order by r.at $$;

create or replace function public.pw_req_done(p_key text, p_code text, p_ok boolean) returns void
language plpgsql security definer set search_path=public,extensions as $$
declare r record; u uuid;
begin
  if not is_owner() then raise exception '대표만 할 수 있어요'; end if;
  select * into r from pw_req where pw_req.key=p_key and pw_req.code=p_code and pw_req.at>now()-interval '1 day';
  if r.key is null then raise exception '신청이 바뀌었거나 끝났어요. 다시 확인해 주세요.'; end if;
  if p_ok and r.kind='staff' then
    u := substr(r.key,4)::uuid;
    if exists(select 1 from accounts where uid=u and role='대표') then raise exception '대표 계정은 바꿀 수 없어요'; end if;
    update auth.users set encrypted_password=r.hash, updated_at=now() where id=u;
    delete from auth.sessions where user_id=u; -- 예전에 로그인된 기기는 모두 로그아웃
  elsif p_ok and r.kind='member' then
    delete from member_pins where mid=substr(r.key,4);
  end if;
  delete from pw_req where pw_req.key=p_key;
end $$;

revoke all on function public.pw_request(text,text,text,text), public.pw_req_list(), public.pw_req_done(text,text,boolean) from public, anon, authenticated;
grant execute on function public.pw_request(text,text,text,text) to anon, authenticated;
grant execute on function public.pw_req_list(), public.pw_req_done(text,text,boolean) to authenticated;
