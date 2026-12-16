-- 바른몸 CRM 회원용 조회: 이름+휴대폰번호가 맞으면 본인 정보만 돌려줌 (선택: 대표가 켜면 PIN 추가)
create table if not exists public.member_pins(mid text primary key, hash text not null, at timestamptz default now());
alter table public.member_pins enable row level security;
revoke all on public.member_pins from anon, authenticated;
create table if not exists public.member_tries(id bigserial primary key, key text not null, ok boolean not null, at timestamptz default now());
alter table public.member_tries enable row level security;
revoke all on public.member_tries from anon, authenticated;

create or replace function public.member_cfg() returns jsonb language sql stable security definer set search_path=public as
$$ select coalesce((select data from docs where col='settings' and id='member'),'{}'::jsonb) $$;

create or replace function public.member_view(nm text, ph text, pin text default null) returns jsonb
language plpgsql security definer set search_path=public,extensions as $$
declare cfg jsonb := member_cfg(); d text := regexp_replace(coalesce(ph,''),'\D','','g'); n text := regexp_replace(coalesce(nm,''),'\s','','g');
  mids text[]; mid text; m jsonb; ph_hash text; fails int; res jsonb; sh jsonb;
begin
  if coalesce((cfg->>'on')::boolean,false) is not true then raise exception '센터에서 회원 조회를 아직 열지 않았어요.'; end if;
  select count(*) into fails from member_tries where key=d and not ok and at>now()-interval '10 minutes';
  if fails>=5 then raise exception '여러 번 틀려서 10분 동안 잠겼어요. 잠시 뒤 다시 해 주세요.'; end if;
  select array_agg(id) into mids from docs where col='members' and regexp_replace(coalesce(data->>'name',''),'\s','','g')=n
     and regexp_replace(coalesce(data->>'phone',''),'\D','','g')=d and length(d)>=10 and coalesce((data->>'deleted')::boolean,false)=false;
  if mids is null or array_length(mids,1)<>1 then
    insert into member_tries(key,ok) values(d,false);
    raise exception '이름과 휴대폰 번호가 센터에 등록된 정보와 맞지 않아요.';
  end if;
  mid := mids[1];
  if coalesce((cfg->>'pin')::boolean,false) then
    select hash into ph_hash from member_pins where member_pins.mid=member_view.mid;
    if pin is null or length(pin)<4 then
      raise exception '%', case when ph_hash is null then 'PIN_NEW' else 'PIN_NEED' end;
    end if;
    if ph_hash is null then insert into member_pins(mid,hash) values(mid,encode(digest(mid||':'||pin,'sha256'),'hex'));
    elsif ph_hash<>encode(digest(mid||':'||pin,'sha256'),'hex') then
      insert into member_tries(key,ok) values(d,false); raise exception '비밀번호(PIN)가 맞지 않아요.';
    end if;
  end if;
  insert into member_tries(key,ok) values(d,true);
  delete from member_tries where at<now()-interval '1 day';
  sh := coalesce(cfg->'show','{}'::jsonb);
  select data into m from docs where col='members' and id=mid;
  res := jsonb_build_object(
    'mid',mid,
    'center',(select jsonb_build_object('name',data->'name','tel',data->'tel','addr',data->'addr','absDeduct',data->'absDeduct') from docs where col='settings' and id='center'),
    'cfg',jsonb_build_object('show',sh,'notice',cfg->'notice','pin',coalesce((cfg->>'pin')::boolean,false)),
    'member',jsonb_build_object('name',m->'name','phone',m->'phone','birth',m->'birth','gender',m->'gender','joined',m->'joined','points',m->'points','staff',m->'staff','no',m->'no','smsOff',m->'smsOff'),
    'staff',(select coalesce(jsonb_object_agg(id,data->'name'),'{}'::jsonb) from docs where col='staff'),
    'passes',(select coalesce(jsonb_object_agg(id,data),'{}'::jsonb) from docs where col='passes' and data->>'mid'=mid),
    'pays',case when coalesce((sh->>'pays')::boolean,true) then (select coalesce(jsonb_object_agg(id,data-'note'-'staff'),'{}'::jsonb) from docs where col='pays' and data->>'mid'=mid) else '{}'::jsonb end,
    'sched',(select coalesce(jsonb_object_agg(s.id,s.items),'{}'::jsonb) from (
        select d2.id, jsonb_agg(jsonb_build_object('id',it->'id','time',it->'time','dur',it->'dur','type',it->'type','name',it->'name','staff',it->'staff','cx',it->'cx','ded',it->'ded',
          'bk',(select jsonb_agg(b) from jsonb_array_elements(it->'bk') b where b->>'m'=mid))) items
        from docs d2, jsonb_array_elements(d2.data->'items') it
        where d2.col='sched' and exists(select 1 from jsonb_array_elements(it->'bk') b where b->>'m'=mid)
        group by d2.id) s),
    'contracts',case when coalesce((sh->>'contracts')::boolean,true) then (select coalesce(jsonb_object_agg(id,data-'ua'-'by'),'{}'::jsonb) from docs where col='contracts' and data->>'mid'=mid) else '{}'::jsonb end,
    'notices',(select coalesce(jsonb_agg(data order by data->>'at' desc),'[]'::jsonb) from docs where col='notices' and coalesce((data->>'member')::boolean,false))
  );
  return res;
end $$;

-- 대표: 회원 PIN 초기화
create or replace function public.member_pin_reset(m text) returns void language plpgsql security definer set search_path=public as $$
begin if not is_staff() then raise exception '직원만 할 수 있어요'; end if; delete from member_pins where mid=m; end $$;
-- 대표: PIN 만든 회원 목록
create or replace function public.member_pin_list() returns table(mid text, at timestamptz) language sql stable security definer set search_path=public as
$$ select mid, at from member_pins where is_staff() $$;
-- 대표: 최근 회원 접속 기록
create or replace function public.member_log() returns table(key text, ok boolean, at timestamptz) language sql stable security definer set search_path=public as
$$ select right(key,4), ok, at from member_tries where is_owner() order by at desc limit 200 $$;

revoke all on function public.member_view(text,text,text), public.member_cfg(), public.member_pin_reset(text), public.member_pin_list(), public.member_log() from public;
grant execute on function public.member_view(text,text,text) to anon, authenticated;
grant execute on function public.member_pin_reset(text), public.member_pin_list(), public.member_log() to authenticated;
