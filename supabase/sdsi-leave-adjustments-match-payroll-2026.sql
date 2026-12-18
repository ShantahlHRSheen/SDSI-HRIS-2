-- SDSI: Jul–Dec 2026 leave balances matched to the payroll (per HR: the
-- leave used and balance sheet built from the payroll is correct).
-- For these employees the October leave balance sheet differed from the VL/SL
-- days actually paid in the July–September payroll; the adjustment now
-- equals the July–September days paid (a negative adjustment = days used
-- before the HRIS). October–December leave stays as filed in the HRIS.
--   Ara Juniella Aling      VL 0.5 → 0,  SL 0.5 → 0
--   Erika Grace Bulaclac    SL 2.5 → 1.5
--   Wendie Halog            SL 2.5 → 1.5
--   Ma. Abegail Fatima Jaba SL 2.5 → 1.5
--   Clover Riomalos         VL 1 → 2,    SL 1 → 0
-- (Frank dela Cruz's 2 VL days paid in Jan–Jun aren't changed: he had no paid
-- leave credits yet, and Jan–Jun is closed.)
-- Running it again sets the same figures.
insert into leave_credit_adjustments (employee_id, leave_type_id, period_key, days, note, updated_by)
values
  ('emp-039', 'lt-vl', '2026-H2', 0,    'Matched to payroll: 0 VL used Jul–Sep 2026', 'emp-012'),
  ('emp-039', 'lt-sl', '2026-H2', 0,    'Matched to payroll: 0 SL used Jul–Sep 2026', 'emp-012'),
  ('emp-010', 'lt-sl', '2026-H2', -1.5, 'Matched to payroll: 1.5 SL used Jul–Sep 2026', 'emp-012'),
  ('emp-007', 'lt-sl', '2026-H2', -1.5, 'Matched to payroll: 1.5 SL used Jul–Sep 2026', 'emp-012'),
  ('emp-051', 'lt-sl', '2026-H2', -1.5, 'Matched to payroll: 1.5 SL used Jul–Sep 2026', 'emp-012'),
  ('emp-056', 'lt-vl', '2026-H2', -2,   'Matched to payroll: 2 VL used Jul–Sep 2026', 'emp-012'),
  ('emp-056', 'lt-sl', '2026-H2', 0,    'Matched to payroll: 0 SL used Jul–Sep 2026', 'emp-012')
on conflict (employee_id, leave_type_id, period_key) do update
  set days = excluded.days, note = excluded.note, updated_by = excluded.updated_by, updated_at = now();

select e.first_name || ' ' || e.last_name as employee, a.leave_type_id, a.period_key, a.days, a.note
  from leave_credit_adjustments a join employees e on e.id = a.employee_id
 where a.period_key = '2026-H2' and a.employee_id in ('emp-039', 'emp-010', 'emp-007', 'emp-051', 'emp-056')
 order by 1, 2;
