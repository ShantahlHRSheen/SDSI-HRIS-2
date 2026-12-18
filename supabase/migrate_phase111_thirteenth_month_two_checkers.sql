-- Phase 111 (SDSI): the 13th month pay is checked by two people and released
-- by the Corporate Treasurer.
--   * 'checked'  — Corporate Treasurer (Joan Mariette O. Santarina)
--   * 'checked2' — Chief Finance Officer (Maricris Barlinan)
--   * 'released' — Corporate Treasurer, only after BOTH checks, for the same total
-- Replaces phases 107 and 110. Signatures: the Treasurer's Released-by signature
-- (signatures/released-by.png) prints on her Checked by and Released by lines;
-- the CFO's 13th month signature (signatures/thirteenth-checked-by.png) on hers.
-- Row Level Security stays on; employees still read only their own sign-offs.
--
-- Safe to run more than once.

alter table thirteenth_month_signoffs drop constraint if exists thirteenth_month_signoffs_step_check;
alter table thirteenth_month_signoffs add constraint thirteenth_month_signoffs_step_check
  check (step in ('checked', 'checked2', 'released'));

create or replace function app_can_sign_thirteenth_month(step text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case step
    when 'checked' then app_has_any_role(array['treasurer']::app_role[])
    when 'checked2' then app_has_any_role(array['cfo']::app_role[])
    when 'released' then app_has_any_role(array['treasurer']::app_role[])
    else false
  end;
$$;
revoke all on function app_can_sign_thirteenth_month(text) from public, anon;
grant execute on function app_can_sign_thirteenth_month(text) to authenticated;

-- Released only when both checks are there for the same total.
create or replace function app_thirteenth_month_both_checked(p_year int, p_employee text, p_total numeric)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select count(distinct c.step) = 2
  from thirteenth_month_signoffs c
  where c.year = p_year and c.employee_id = p_employee
    and c.step in ('checked', 'checked2') and c.signed_total = p_total;
$$;
revoke all on function app_thirteenth_month_both_checked(int, text, numeric) from public, anon;
grant execute on function app_thirteenth_month_both_checked(int, text, numeric) to authenticated;

drop policy if exists "thirteenth month signoffs sign" on thirteenth_month_signoffs;
create policy "thirteenth month signoffs sign" on thirteenth_month_signoffs for insert to authenticated
  with check (
    app_can_sign_thirteenth_month(step)
    and (step <> 'released' or app_thirteenth_month_both_checked(year, employee_id, signed_total))
  );

drop policy if exists "thirteenth month signoffs re-sign" on thirteenth_month_signoffs;
create policy "thirteenth month signoffs re-sign" on thirteenth_month_signoffs for update to authenticated
  using (app_can_sign_thirteenth_month(step))
  with check (
    app_can_sign_thirteenth_month(step)
    and (step <> 'released' or app_thirteenth_month_both_checked(year, employee_id, signed_total))
  );

-- The CFO's own 13th month signature image (she signs 'checked2').
drop policy if exists "thirteenth checker signature upload" on storage.objects;
create policy "thirteenth checker signature upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'company-documents' and name = 'signatures/thirteenth-checked-by.png' and app_can_sign_thirteenth_month('checked2'));

drop policy if exists "thirteenth checker signature replace" on storage.objects;
create policy "thirteenth checker signature replace" on storage.objects for update to authenticated
  using (bucket_id = 'company-documents' and name = 'signatures/thirteenth-checked-by.png' and app_can_sign_thirteenth_month('checked2'))
  with check (bucket_id = 'company-documents' and name = 'signatures/thirteenth-checked-by.png' and app_can_sign_thirteenth_month('checked2'));

drop policy if exists "thirteenth checker signature remove" on storage.objects;
create policy "thirteenth checker signature remove" on storage.objects for delete to authenticated
  using (bucket_id = 'company-documents' and name = 'signatures/thirteenth-checked-by.png' and app_can_sign_thirteenth_month('checked2'));
