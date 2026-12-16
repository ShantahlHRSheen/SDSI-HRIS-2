-- SDSI 2026 13th month: put Rhea Francisco (emp-063) on the 13th month list,
-- with her previously computed figures (Jan-Apr at full basic, Jan-Nov payroll).
update thirteenth_month_entries
   set included = true, updated_by = 'Evangelista - Sheena - A.', updated_at = now()
 where year = 2026 and employee_id = 'emp-063';

select employee_id, included, vl_days from thirteenth_month_entries
 where year = 2026 and employee_id = 'emp-063';
