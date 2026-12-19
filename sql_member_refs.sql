-- 바른몸 CRM: 회원 화면 "친구 소개 적립금" 카드용 (member_view는 건드리지 않음)
-- 본인 확인(이름+휴대폰, PIN 켜져 있으면 PIN)은 member_view와 같은 방식. 본인의 소개 요약(refSum)과 포인트만 돌려줌.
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
  return jsonb_build_object('sum',coalesce(m->'refSum','[]'::jsonb),'points',m->'points','cfg',coalesce(rc,'{}'::jsonb));
end $$;
revoke all on function public.member_refs(text,text,text) from public;
grant execute on function public.member_refs(text,text,text) to anon, authenticated;
