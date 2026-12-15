-- SDSI: Twinkle Ann Marayag (emp-047, resigned; last paid September 2026) is
-- included on the 2026 13th month list with the employees in the December
-- payroll. Needs migrate_phase108_thirteenth_month_list.sql.
insert into thirteenth_month_entries (year, employee_id, included, updated_by, updated_at)
values (2026, 'emp-047', true, 'Evangelista - Sheena - A.', now())
on conflict (year, employee_id) do update set included = true, updated_at = now();

select year, employee_id, included from thirteenth_month_entries where year = 2026 and employee_id = 'emp-047';
