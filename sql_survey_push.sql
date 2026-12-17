-- 구글폼 새 응답을 바로 CRM에 넣는 함수 (Apps Script가 부름). 읽기는 못 하고, 설문 추가와 새 잠재고객 등록만 해요.
create or replace function public.survey_push(p jsonb) returns text
language plpgsql security definer set search_path=public as $$
declare
  sid text := p->>'id'; nm text := left(coalesce(p->>'name',''),40); ph text := regexp_replace(coalesce(p->>'phone',''),'\D','','g');
  ts text := left(coalesce(p->>'ts',''),40); q jsonb := p->'q'; a jsonb := p->'a'; cur jsonb; lst jsonb; td text := to_char(now() at time zone 'Asia/Seoul','YYYY-MM-DD');
begin
  if sid is null or sid !~ '^(0[0-9]{9,10}|nm_[^\s]{1,30})$' then raise exception 'bad id'; end if;
  if ts = '' or jsonb_typeof(q)<>'array' or jsonb_typeof(a)<>'array' or jsonb_array_length(a)>150 or length(p::text)>80000 then raise exception 'bad data'; end if;
  select data into cur from docs where col='surveys' and id=sid;
  if cur is null then
    cur := jsonb_build_object('form','사전설문조사','q',q,'name',nm,'phone',ph,'list','[]'::jsonb);
  end if;
  lst := coalesce(cur->'list','[]'::jsonb);
  if exists (select 1 from jsonb_array_elements(lst) x where x->>'ts' = ts) then return 'dup'; end if;
  if jsonb_array_length(lst) >= 30 then raise exception 'too many'; end if;
  cur := cur || jsonb_build_object('q',q,'list',lst || jsonb_build_array(jsonb_build_object('ts',ts,'a',a)),'at',(extract(epoch from now())*1000)::bigint,'live',true);
  insert into docs(col,id,data) values('surveys',sid,cur) on conflict (col,id) do update set data=excluded.data;
  -- 회원도 잠재고객도 아니면 잠재고객으로 등록
  if length(ph) >= 10 and not exists (select 1 from docs where col='members' and right(regexp_replace(coalesce(data->>'phone',''),'\D','','g'),8)=right(ph,8))
     and not exists (select 1 from docs where col='leads' and right(regexp_replace(coalesce(data->>'phone',''),'\D','','g'),8)=right(ph,8)) then
    insert into docs(col,id,data) values('leads','gf_'||ph, jsonb_build_object('name',nm,'phone',ph,'status','문의','source','','ch','온라인','interest','','date',td,'visit','','visitT','','staff','','fail','','came',false,
      'from','구글폼','at',(extract(epoch from now())*1000)::bigint,'logs',jsonb_build_array(jsonb_build_object('d',td,'t','구글폼 사전설문 응답 ('||ts||')','by','구글폼'))))
    on conflict (col,id) do nothing;
  end if;
  return 'ok';
end $$;
revoke all on function public.survey_push(jsonb) from public;
grant execute on function public.survey_push(jsonb) to anon, authenticated;
