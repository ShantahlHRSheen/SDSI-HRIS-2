-- Phase 107: the 13th month pay is checked by the Chief Finance Officer.
--
-- Until now the 13th month's "Checked by" was the Sr. Accounting Assistant,
-- as on vouchers. From now on, for the 13th month only, it is the CFO; the
-- Corporate Treasurer still releases it (after it's checked, for the same
-- total). Vouchers don't change.
-- The CFO's signature for 13th month slips: signatures/thirteenth-checked-by.png
-- in company-documents, uploaded by the CFO (HR can manage it too).
--
-- Safe to run more than once.

create or replace function app_can_sign_thirteenth_month(step text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case step
    when 'checked' then app_has_any_role(array['cfo']::app_role[])
    when 'released' then app_has_any_role(array['treasurer']::app_role[])
    else false
  end;
$$;
revoke all on function app_can_sign_thirteenth_month(text) from public, anon;
grant execute on function app_can_sign_thirteenth_month(text) to authenticated;

drop policy if exists "thirteenth month signoffs sign" on thirteenth_month_signoffs;
create policy "thirteenth month signoffs sign" on thirteenth_month_signoffs for insert to authenticated
  with check (
    app_can_sign_thirteenth_month(step)
    and (
      step = 'checked'
      or exists (
        select 1 from thirteenth_month_signoffs c
        where c.year = thirteenth_month_signoffs.year
          and c.employee_id = thirteenth_month_signoffs.employee_id
          and c.step = 'checked'
          and c.signed_total = thirteenth_month_signoffs.signed_total
      )
    )
  );

drop policy if exists "thirteenth month signoffs re-sign" on thirteenth_month_signoffs;
create policy "thirteenth month signoffs re-sign" on thirteenth_month_signoffs for update to authenticated
  using (app_can_sign_thirteenth_month(step))
  with check (
    app_can_sign_thirteenth_month(step)
    and (
      step = 'checked'
      or exists (
        select 1 from thirteenth_month_signoffs c
        where c.year = thirteenth_month_signoffs.year
          and c.employee_id = thirteenth_month_signoffs.employee_id
          and c.step = 'checked'
          and c.signed_total = thirteenth_month_signoffs.signed_total
      )
    )
  );

-- The CFO's own 13th month signature image.
drop policy if exists "thirteenth checker signature upload" on storage.objects;
create policy "thirteenth checker signature upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'company-documents' and name = 'signatures/thirteenth-checked-by.png' and app_can_sign_thirteenth_month('checked'));

drop policy if exists "thirteenth checker signature replace" on storage.objects;
create policy "thirteenth checker signature replace" on storage.objects for update to authenticated
  using (bucket_id = 'company-documents' and name = 'signatures/thirteenth-checked-by.png' and app_can_sign_thirteenth_month('checked'))
  with check (bucket_id = 'company-documents' and name = 'signatures/thirteenth-checked-by.png' and app_can_sign_thirteenth_month('checked'));

drop policy if exists "thirteenth checker signature remove" on storage.objects;
create policy "thirteenth checker signature remove" on storage.objects for delete to authenticated
  using (bucket_id = 'company-documents' and name = 'signatures/thirteenth-checked-by.png' and app_can_sign_thirteenth_month('checked'));
