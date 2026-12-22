-- 직원이 자기 인센티브를 언제든 볼 수 있게 (12/22 대표 지시)
-- 읽기 규칙만 바꿈. 쓰기 규칙(docs_i/docs_u/docs_d)은 그대로라 급여설정·급여정산은 대표만 고칠 수 있음.
--  paycfg(급여 비율): 대표 전체 + 직원은 자기 것만
--  payroll(급여 명세서): 대표 전체 + 직원은 공개·확정된 자기 것만 (전과 같음)
--  payobj(급여 이의 제기): 대표 전체 + 직원은 자기 것만 (전에는 직원 모두 읽을 수 있었음)
begin;
drop policy if exists docs_r on public.docs;
create policy docs_r on public.docs for select to authenticated
  using (is_staff() and (col not in ('payroll','paycfg','payobj') or is_owner()
    or (col='payroll' and data->>'staff'=my_staff_id() and coalesce((data->>'done')::boolean,false))
    or (col='paycfg' and id=my_staff_id())
    or (col='payobj' and data->>'staff'=my_staff_id())));
commit;
