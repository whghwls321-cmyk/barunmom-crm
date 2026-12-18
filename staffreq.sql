-- 직원 회원가입 → 대표 수락 (12/18)
-- 1) 가입 신청: 로그인만 된 사람이 이름·번호로 신청 → accounts에 active=false로 들어감(아무 자료도 못 봄)
create or replace function public.request_staff(p_name text, p_phone text) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception '로그인이 필요해요'; end if;
  if not exists(select 1 from accounts where role='대표') then raise exception '대표 등록이 먼저 필요해요'; end if;
  if exists(select 1 from accounts where uid=me) then return jsonb_build_object('ok',true,'already',true); end if;
  insert into accounts(uid,staff_id,name,phone,role,active) values(me,'rq_'||replace(me::text,'-',''),left(p_name,20),regexp_replace(p_phone,'\D','','g'),'강사',false);
  return jsonb_build_object('ok',true,'pending',true);
end $$;
-- 2) 대표 수락: 같은 번호 기존 직원(docs staff)이 있으면 그 직원에 연결, 없으면 새 직원 만들기
create or replace function public.approve_staff(p_uid uuid) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare a record; old record; sid text;
begin
  if not is_owner() then raise exception '대표만 할 수 있어요'; end if;
  select * into a from accounts where uid=p_uid; if a is null then raise exception '신청을 찾지 못했어요'; end if;
  select id,data into old from docs where col='staff' and regexp_replace(coalesce(data->>'phone',''),'\D','','g')=a.phone and coalesce(data->>'role','')<>'대표' order by id limit 1;
  if old.id is not null and not exists(select 1 from accounts where staff_id=old.id and uid<>p_uid) then
    sid:=old.id;
    update docs set data=data||jsonb_build_object('uid',p_uid::text,'active',true), updated_at=now() where col='staff' and id=sid;
  else
    sid:='su_'||replace(p_uid::text,'-','');
    insert into docs(col,id,data) values('staff',sid,jsonb_build_object('name',a.name,'phone',a.phone,'role','강사','uid',p_uid::text,'active',true,'join',to_char(now() at time zone 'Asia/Seoul','YYYY-MM-DD'),'self',1)) on conflict(col,id) do update set data=docs.data||excluded.data;
  end if;
  update accounts set staff_id=sid, active=true where uid=p_uid;
  return jsonb_build_object('ok',true,'staff',sid,'linked',old.id is not null);
end $$;
-- 3) 대표 거절: 신청 지우기 (로그인 계정도 삭제)
create or replace function public.reject_staff(p_uid uuid) returns void language plpgsql security definer set search_path=public,extensions,auth as $$
begin
  if not is_owner() then raise exception '대표만 할 수 있어요'; end if;
  if exists(select 1 from accounts where uid=p_uid and active) then raise exception '이미 수락된 직원이에요'; end if;
  delete from accounts where uid=p_uid; delete from auth.users where id=p_uid;
end $$;
grant execute on function public.request_staff(text,text), public.approve_staff(uuid), public.reject_staff(uuid) to authenticated;
