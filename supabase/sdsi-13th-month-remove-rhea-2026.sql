-- SDSI 2026 13th month: take Rhea Francisco (emp-063) off the 13th month list,
-- and remove the initial computation shared to her My Payslips.
-- Her saved figures (Jan-Apr full basic, VL) are kept, in case she's added back.
update thirteenth_month_entries
   set included = false, updated_by = 'Evangelista - Sheena - A.', updated_at = now()
 where year = 2026 and employee_id = 'emp-063';

delete from thirteenth_month_slips
 where year = 2026 and employee_id = 'emp-063';

select (select included from thirteenth_month_entries where year = 2026 and employee_id = 'emp-063') as on_list,
       (select count(*) from thirteenth_month_slips where year = 2026 and employee_id = 'emp-063') as shared_slips;
