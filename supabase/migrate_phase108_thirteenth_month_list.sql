-- Phase 108: who is on the 13th month list.
--
-- The 13th Month page lists the employees in the year's latest payroll month
-- (e.g. the December payroll), plus anyone HR adds — such as an employee who
-- resigned during the year and is paid their 13th month with their final pay.
-- HR adds them with "Include on the 13th month list" (stored here).
--
-- Safe to run more than once.
alter table thirteenth_month_entries add column if not exists included boolean not null default false;
