-- 바른몸 CRM 히스토리: docs 변경을 서버에서 자동 기록 (누가·언제·무엇)
create table if not exists public.hist(id bigserial primary key, at timestamptz not null default now(), uid uuid, who text, col text, did text, op text, label text, info jsonb);
create index if not exists hist_at on public.hist(at desc);
alter table public.hist enable row level security;
revoke all on public.hist from anon, authenticated;
grant select on public.hist to authenticated;
drop policy if exists hist_owner_read on public.hist;
create policy hist_owner_read on public.hist for select to authenticated using (is_owner());

create or replace function public.docs_hist() returns trigger language plpgsql security definer set search_path=public as $$
declare o jsonb; n jsonb; c text; i text; w text; lab text; inf jsonb; ks jsonb;
begin
  if tg_op='DELETE' then o:=old.data; c:=old.col; i:=old.id; else n:=new.data; c:=new.col; i:=new.id; if tg_op='UPDATE' then o:=old.data; end if; end if;
  if c not in ('members','passes','pays','products','goods','classes','sched','contracts','staff','notices','leads') then return null; end if;
  if tg_op='UPDATE' and o=n then return null; end if;
  select name into w from accounts where uid=auth.uid();
  if c='sched' then
    select jsonb_agg(x) into inf from (
      select jsonb_build_object('t',it->>'time','nm',it->>'name','ty',it->>'type','sf',it->>'staff','m',b->>'m','a',q.ob->>'st','b',b->>'st') x
        from jsonb_array_elements(coalesce(n->'items','[]'::jsonb)) it
        cross join lateral jsonb_array_elements(coalesce(it->'bk','[]'::jsonb)) b
        left join lateral (select ob from jsonb_array_elements(coalesce(o->'items','[]'::jsonb)) oit, jsonb_array_elements(coalesce(oit->'bk','[]'::jsonb)) ob where ob->>'id'=b->>'id' limit 1) q on true
        where q.ob is null or (q.ob->>'st') is distinct from (b->>'st')
      union all
      select jsonb_build_object('t',oit->>'time','nm',oit->>'name','ty',oit->>'type','sf',oit->>'staff','m',ob->>'m','a',ob->>'st','b','삭제')
        from jsonb_array_elements(coalesce(o->'items','[]'::jsonb)) oit
        cross join lateral jsonb_array_elements(coalesce(oit->'bk','[]'::jsonb)) ob
        where not exists(select 1 from jsonb_array_elements(coalesce(n->'items','[]'::jsonb)) it2, jsonb_array_elements(coalesce(it2->'bk','[]'::jsonb)) b2 where b2->>'id'=ob->>'id')
      union all
      select jsonb_build_object('t',it->>'time','nm',it->>'name','ty',it->>'type','sf',it->>'staff','ev',case when q2.oi is null then '수업 추가' else '폐강' end)
        from jsonb_array_elements(coalesce(n->'items','[]'::jsonb)) it
        left join lateral (select oi from jsonb_array_elements(coalesce(o->'items','[]'::jsonb)) oi where oi->>'id'=it->>'id' limit 1) q2 on true
        where it->>'type'='group' and (q2.oi is null or (coalesce(it->>'cx','')<>'' and coalesce(it->>'cx','false')<>'false' and coalesce(q2.oi->>'cx','false') in ('','false','null')))
    ) s;
    if inf is null then return null; end if;
    lab := i;
  else
    select jsonb_agg(k) into ks from (select key k from jsonb_each(coalesce(n,'{}'::jsonb)) union select key from jsonb_each(coalesce(o,'{}'::jsonb))) z
      where (n->k) is distinct from (o->k) and k not in ('at','plog','log','lastVisit','visitBase','paidTotal','lastPay','firstPay','uat');
    if tg_op='UPDATE' and ks is null then return null; end if;
    lab := coalesce(n->>'name',o->>'name',n->>'title',o->>'title',n->>'item',o->>'item',i);
    inf := jsonb_build_object('k',case when tg_op='UPDATE' then ks else null end,'m',coalesce(n->>'mid',o->>'mid'),'amt',case when c='pays' then coalesce(n->'amount',o->'amount') else null end);
  end if;
  insert into hist(uid,who,col,did,op,label,info) values(auth.uid(),w,c,i,tg_op,left(lab,200),inf);
  return null;
exception when others then
  return null; -- 기록이 실패해도 원래 저장은 절대 막지 않음
end $$;
drop trigger if exists docs_hist_t on public.docs;
create trigger docs_hist_t after insert or update or delete on public.docs for each row execute function public.docs_hist();
