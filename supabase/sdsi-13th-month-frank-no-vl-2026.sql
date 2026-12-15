-- SDSI 2026 13th month: no monetized VL for Frank dela Cruz.
insert into thirteenth_month_entries (year, employee_id, vl_days, updated_by, updated_at)
values (2026, '04de235f-e05f-426a-842a-3f6109d5ae8a', 0, 'Evangelista - Sheena - A.', now())
on conflict (year, employee_id) do update
  set vl_days = 0, updated_by = excluded.updated_by, updated_at = now();

select employee_id, vl_days from thirteenth_month_entries
 where year = 2026 and employee_id = '04de235f-e05f-426a-842a-3f6109d5ae8a';
