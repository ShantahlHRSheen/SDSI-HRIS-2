-- SDSI 2026 13th month: match HR's file (13th_month_pay_2026.xlsx).
-- Only the 13th month figures change; payroll records are untouched.

-- Jemima Amestoso: Apr 16-30 basic 5,071 (without the 3,159 back pay)
update thirteenth_month_entries
   set months = jsonb_set(months, '{4}', coalesce(months->'4', '{}'::jsonb) || '{"b2":5071}'::jsonb),
       updated_by = 'Evangelista - Sheena - A.', updated_at = now()
 where year = 2026 and employee_id = 'emp-064';

-- Ronald Lugtu: May 1-15 basic 9,000, no lates
update thirteenth_month_entries
   set months = jsonb_set(months, '{5}', coalesce(months->'5', '{}'::jsonb) || '{"b1":9000,"l1":0}'::jsonb),
       updated_by = 'Evangelista - Sheena - A.', updated_at = now()
 where year = 2026 and employee_id = 'emp-037';

-- Dayanara Flores: Aug 1-15 basic 2,085 less 250.49 lates
update thirteenth_month_entries
   set months = jsonb_set(months, '{8}', coalesce(months->'8', '{}'::jsonb) || '{"b1":2085,"l1":250.49}'::jsonb),
       updated_by = 'Evangelista - Sheena - A.', updated_at = now()
 where year = 2026 and employee_id = 'emp-053';

-- Daily rates for the monetized VL (HR's file)
update thirteenth_month_entries t
   set daily_rate = v.rate, updated_by = 'Evangelista - Sheena - A.', updated_at = now()
  from (values ('emp-054', 718),   -- Jemuel Castillo
               ('emp-053', 718),   -- Dayanara Flores
               ('emp-051', 743),   -- Ma. Abegail Jaba
               ('emp-066', 555))   -- Charles Bryan Villamor
       as v(employee_id, rate)
 where t.year = 2026 and t.employee_id = v.employee_id;

-- Romelito Domecillo: monthly 25,000 = basic 12,500 every cut-off (Jan-Dec); lates stay as paid
update thirteenth_month_entries t
   set months = t.months || (
         select jsonb_object_agg(m::text,
                  coalesce(t.months->(m::text), '{}'::jsonb) || '{"b1":12500,"b2":12500}'::jsonb)
           from generate_series(1, 12) m),
       updated_by = 'Evangelista - Sheena - A.', updated_at = now()
 where t.year = 2026 and t.employee_id = 'emp-022';

-- Arnie Pangilinan (Mar 16-31 = 6,742) is already as HR wants: no change.

select employee_id, daily_rate, months->'4' as apr, months->'5' as may, months->'8' as aug
  from thirteenth_month_entries
 where year = 2026 and employee_id in ('emp-064','emp-037','emp-053','emp-054','emp-051','emp-066','emp-022')
 order by employee_id;
