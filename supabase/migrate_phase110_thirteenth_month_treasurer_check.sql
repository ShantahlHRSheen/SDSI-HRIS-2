-- Phase 110 (SDSI): the 13th month pay is checked AND released by the
-- Corporate Treasurer. Replaces phase 107's CFO check. Released still needs a
-- matching "checked" for the same total. Her one Released-by signature prints
-- on both lines (set in the app, lib/companies.ts). Vouchers don't change.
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
    when 'checked' then app_has_any_role(array['treasurer']::app_role[])
    when 'released' then app_has_any_role(array['treasurer']::app_role[])
    else false
  end;
$$;
revoke all on function app_can_sign_thirteenth_month(text) from public, anon;
grant execute on function app_can_sign_thirteenth_month(text) to authenticated;
