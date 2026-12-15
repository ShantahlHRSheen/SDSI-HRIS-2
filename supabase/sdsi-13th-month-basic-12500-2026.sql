-- SDSI 2026 13th month: basic pay of 12,500 per cut-off (all 24 cut-offs, Jan-Dec)
-- for Marlyn Leonardo, Maricris Barlinan, Randel Segovia and Chester Rosales.
-- Only the basic (b1/b2) is replaced; lates stay as paid (Marlyn: 97 on May 1-15).
update thirteenth_month_entries t
   set months = t.months || (
         select jsonb_object_agg(m::text,
                  coalesce(t.months->(m::text), '{}'::jsonb) || '{"b1":12500,"b2":12500}'::jsonb)
           from generate_series(1, 12) m),
       updated_by = 'Evangelista - Sheena - A.',
       updated_at = now()
 where t.year = 2026
   and t.employee_id in ('emp-045',  -- Marlyn Leonardo
                         'emp-005',  -- Maricris Barlinan
                         'emp-021',  -- Randel Segovia
                         'emp-020'); -- Chester Rosales

select employee_id,
       (select sum((v->>'b1')::numeric + (v->>'b2')::numeric) from jsonb_each(months) e(k, v)) as basic_total
  from thirteenth_month_entries
 where year = 2026 and employee_id in ('emp-045','emp-005','emp-021','emp-020');
