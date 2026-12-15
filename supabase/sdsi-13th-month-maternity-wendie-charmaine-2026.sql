-- SDSI 2026 13th month: Wendie Halog (emp-007) and Charmaine Bumanlag (emp-008)
-- are on maternity leave. Add them to the 13th month list, and count their
-- leave as full basic pay (all working days present):
--   Charmaine: from Oct 1, daily 671
--   Wendie:    from Nov 16 (Nov 15 is a Sunday), daily 691; Nov 1-15 stays as paid
-- Working days per cut-off (Mon-Sat less holidays, same days most staff were paid):
--   Oct 1-15 13 · Oct 16-31 14 · Nov 1-15 11 · Nov 16-30 12 · Dec 1-15 13 · Dec 16-31 10
-- Overrides only replace the cut-offs listed; Jan-Sep stay as paid.
insert into thirteenth_month_entries (year, employee_id, months, included, updated_by, updated_at)
values
  (2026, 'emp-008',
   '{"10":{"b1":8723,"l1":0,"b2":9394,"l2":0},
     "11":{"b1":7381,"l1":0,"b2":8052,"l2":0},
     "12":{"b1":8723,"l1":0,"b2":6710,"l2":0}}'::jsonb,
   true, 'Evangelista - Sheena - A.', now()),
  (2026, 'emp-007',
   '{"11":{"b2":8292,"l2":0},
     "12":{"b1":8983,"l1":0,"b2":6910,"l2":0}}'::jsonb,
   true, 'Evangelista - Sheena - A.', now())
on conflict (year, employee_id) do update
  set months     = thirteenth_month_entries.months || excluded.months,
      included   = true,
      updated_by = excluded.updated_by,
      updated_at = now();

select employee_id, included, months from thirteenth_month_entries
 where year = 2026 and employee_id in ('emp-007', 'emp-008');
