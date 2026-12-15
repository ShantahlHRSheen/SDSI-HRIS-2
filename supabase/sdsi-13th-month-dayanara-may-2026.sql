-- SDSI 2026 13th month: Dayanara Flores (emp-053), May 16-31 cut-off
-- = basic 7,645 less 40 lates (7,605), per HR. The other cut-offs (incl. Aug 1-15)
-- stay as computed. Payroll records untouched.
update thirteenth_month_entries
   set months = jsonb_set(months, '{5}', coalesce(months->'5', '{}'::jsonb) || '{"b2":7645,"l2":40}'::jsonb),
       updated_by = 'Evangelista - Sheena - A.',
       updated_at = now()
 where year = 2026 and employee_id = 'emp-053';

select months->'5' as may from thirteenth_month_entries
 where year = 2026 and employee_id = 'emp-053';
