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
    'passes',(select coalesce(jsonb_object_agg(id,data||case when data->>'mid'<>mid then jsonb_build_object('famOf',(select data->>'name' from docs m2 where m2.col='members' and m2.id=docs.data->>'mid')) else '{}'::jsonb end),'{}'::jsonb) from docs where col='passes' and (data->>'mid'=mid or coalesce(data->'fam','[]'::jsonb) ? mid)),
    'famsched',(select coalesce(jsonb_agg(jsonb_build_object('day',d3.id,'time',it->'time','type',it->'type','ded',it->'ded','cx',it->'cx','p',b->'p','st',b->'st')),'[]'::jsonb)
        from docs d3, jsonb_array_elements(d3.data->'items') it, jsonb_array_elements(it->'bk') b
        where d3.col='sched' and b->>'m'<>mid and b->>'p' in (select id from docs where col='passes' and coalesce(data->'fam','[]'::jsonb) ? mid or (col='passes' and data->>'mid'=mid and jsonb_array_length(coalesce(data->'fam','[]'::jsonb))>0))),
    'pays',case when coalesce((sh->>'pays')::boolean,true) then (select coalesce(jsonb_object_agg(id,data-'note'-'staff'),'{}'::jsonb) from docs where col='pays' and data->>'mid'=mid) else '{}'::jsonb end,
    'sched',(select coalesce(jsonb_object_agg(s.id,s.items),'{}'::jsonb) from (
        select d2.id, jsonb_agg(jsonb_build_object('id',it->'id','time',it->'time','dur',it->'dur','type',it->'type','name',it->'name','staff',it->'staff','cx',it->'cx','ded',it->'ded',
          'bk',(select jsonb_agg(b) from jsonb_array_elements(it->'bk') b where b->>'m'=mid))) items
        from docs d2, jsonb_array_elements(d2.data->'items') it
        where d2.col='sched' and exists(select 1 from jsonb_array_elements(it->'bk') b where b->>'m'=mid)
        group by d2.id) s),
    'contracts',case when coalesce((sh->>'contracts')::boolean,true) then (select coalesce(jsonb_object_agg(id,data-'ua'-'by'),'{}'::jsonb) from docs where col='contracts' and data->>'mid'=mid) else '{}'::jsonb end,
    'notices',(select coalesce(jsonb_agg(data order by data->>'at' desc),'[]'::jsonb) from docs where col='notices' and coalesce((data->>'member')::boolean,false)),
    'lrec',case when coalesce((sh->>'lrec')::boolean,true) or coalesce((sh->>'body')::boolean,true) then (select coalesce(jsonb_agg(
        (data-'note'-'from'-'by') || case when coalesce((sh->>'lrnote')::boolean,false) then jsonb_build_object('note',data->'note') else '{}'::jsonb end
        order by data->>'date'),'[]'::jsonb) from docs where col='lrec' and data->>'mid'=mid) else '[]'::jsonb end,
    'stg',(select data->'stg' from docs where col='settings' and id='assess'),
    'events',case when coalesce((sh->>'events')::boolean,true) then (select coalesce(jsonb_agg(jsonb_build_object('name',data->'name','desc',data->'desc','s',data->'s','e',data->'e','color',data->'color')),'[]'::jsonb) from docs where col='events' and coalesce((data->>'member')::boolean,false) and not coalesce((data->>'off')::boolean,false)) else '[]'::jsonb end,
    'sns',case when coalesce((sh->>'sns')::boolean,true) then (select jsonb_build_object('yt',data->'yt'->'url','ig',data->'ig'->'url','nb',data->'nb'->'url') from docs where col='settings' and id='sns') else null end,
    'nj',case when coalesce((sh->>'nj')::boolean,false) then (select data from docs where col='botlog' and id='nj_'||mid) else null end
  );
  return res;
end $$;
