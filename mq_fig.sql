-- 메타인지 챌린지 전용 링크(/mq/): 비밀번호가 맞을 때만 botlog의 mqf_ 그림을 내려줌 (12/22 실행함)
create or replace function public.mq_fig(pin text, ids text[]) returns table(id text, img text)
language sql stable security definer set search_path=public as $$
  select d.id, d.data->>'img' from public.docs d
  where pin='0000' and d.col='botlog' and d.id like 'mqf_%' and d.id = any(ids) limit 60
$$;
revoke all on function public.mq_fig(text,text[]) from public;
grant execute on function public.mq_fig(text,text[]) to anon, authenticated;
