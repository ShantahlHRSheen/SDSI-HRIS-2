-- SDSI 2026 13th month: no monetized VL for these monthly-paid employees.
-- Sets vl_days = 0 (it was 5, Ronald 4). Leave balances are not touched.
update thirteenth_month_entries
   set vl_days = 0, updated_by = 'Evangelista - Sheena - A.', updated_at = now()
 where year = 2026
   and employee_id in (
     'emp-001',  -- Lowel Magdadaro
     'emp-004',  -- Sheilah Magdadaro
     'emp-003',  -- Mark Anthony Magdadaro
     'emp-002',  -- Junrey Japitan
     'emp-005',  -- Maricris Barlinan
     'emp-038',  -- John Paul Michael Papa
     'emp-037',  -- Ronald Lugtu
     'emp-045'   -- Marlyn Leonardo
   );

select employee_id, vl_days from thirteenth_month_entries
 where year = 2026 and employee_id in ('emp-001','emp-002','emp-003','emp-004','emp-005','emp-037','emp-038','emp-045')
 order by employee_id;
