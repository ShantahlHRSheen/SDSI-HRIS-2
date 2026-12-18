-- SDSI 2026 13th month: no monetized VL for Randel Segovia and Chester Rosales
-- (monthly-paid). Sets vl_days = 0 (it was 5). Leave balances are not touched.
update thirteenth_month_entries
   set vl_days = 0, updated_by = 'Evangelista - Sheena - A.', updated_at = now()
 where year = 2026
   and employee_id in ('emp-021',  -- Randel Segovia
                       'emp-020'); -- Chester Rosales

select employee_id, vl_days from thirteenth_month_entries
 where year = 2026 and employee_id in ('emp-020','emp-021');
