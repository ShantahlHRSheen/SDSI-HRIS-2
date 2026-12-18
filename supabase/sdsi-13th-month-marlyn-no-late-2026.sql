-- SDSI 2026 13th month: remove Marlyn Leonardo's (emp-045) 97 late deduction
-- on the May 1-15 cut-off, so her 13th month is the full 25,000.
update thirteenth_month_entries
   set months = jsonb_set(months, '{5}', coalesce(months->'5', '{}'::jsonb) || '{"l1":0}'::jsonb),
       updated_by = 'Evangelista - Sheena - A.',
       updated_at = now()
 where year = 2026 and employee_id = 'emp-045';

select months->'5' as may from thirteenth_month_entries
 where year = 2026 and employee_id = 'emp-045';
