-- SDSI 2026 13th month: Charmaine Palacio Bumanlag (emp-008), Aug 1-15 cut-off
-- = basic 7,381 less 142.59 lates (7,238.41), per HR. Other cut-offs unchanged.
-- Payroll records untouched.
update thirteenth_month_entries
   set months = jsonb_set(months, '{8}', coalesce(months->'8', '{}'::jsonb) || '{"b1":7381,"l1":142.59}'::jsonb),
       updated_by = 'Evangelista - Sheena - A.',
       updated_at = now()
 where year = 2026 and employee_id = 'emp-008';

select months->'8' as aug from thirteenth_month_entries
 where year = 2026 and employee_id = 'emp-008';
