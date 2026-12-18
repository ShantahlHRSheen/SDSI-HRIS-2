-- SDSI 2026 13th month:
--  1) No monetized VL for Romelito Domecillo (monthly-paid).
--  2) Add Maricris Imperial as an employee (Accounting Reliever, Cabanatuan,
--     project-based, daily 590, hired Oct 1, 2026) and put her on the 13th month
--     list with her pay from HR's file. Other details can be filled in on her
--     profile (Employees page).

-- 1) Domecillo
update thirteenth_month_entries
   set vl_days = 0, updated_by = 'Evangelista - Sheena - A.', updated_at = now()
 where year = 2026 and employee_id = 'emp-022';

-- 2) Maricris Imperial
insert into positions (id, title, department_id)
values ('ps-accounting-reliever-48', 'Accounting Reliever', 'dp-acctg')
on conflict (id) do nothing;

insert into employees (id, employee_number, first_name, last_name, nickname, gender,
                       branch_id, department_id, position_id, employment_status,
                       date_hired, payroll_type, daily_rate, status, roles)
values ('emp-069', 'EMP-0198', 'Maricris', 'Imperial', 'Maricris', 'Female',
        'br-cbt', 'dp-acctg', 'ps-accounting-reliever-48', 'project_based',
        '2026-10-01', 'daily', 590, 'active', '{employee}')
on conflict (id) do nothing;

-- Her basic per cut-off (no lates), from HR's file:
--   Oct 1-15 7,537 · Oct 16-31 6,291.50 · Nov 1-15 5,900 · Nov 16-30 4,125.25
--   Dec 1-15 6,940 · Dec 16-30 5,310 (9 days x 590)  => 36,103.75 / 12 = 3,008.65
insert into thirteenth_month_entries (year, employee_id, months, included, vl_days, daily_rate, updated_by, updated_at)
values (2026, 'emp-069',
        '{"10":{"b1":7537,"l1":0,"b2":6291.5,"l2":0},
          "11":{"b1":5900,"l1":0,"b2":4125.25,"l2":0},
          "12":{"b1":6940,"l1":0,"b2":5310,"l2":0}}'::jsonb,
        true, 0, 590, 'Evangelista - Sheena - A.', now())
on conflict (year, employee_id) do update
  set months = excluded.months, included = true, vl_days = 0, daily_rate = 590,
      updated_by = excluded.updated_by, updated_at = now();

select e.id, e.employee_number, e.first_name, e.last_name, t.included, t.vl_days, t.months
  from employees e join thirteenth_month_entries t on t.employee_id = e.id and t.year = 2026
 where e.id in ('emp-069', 'emp-022');
