-- SDSI: Rhea Francisco (emp-063) — 13th month 2026.
-- On maternity leave January–April: per HR, her basic for those months is
-- counted as full at ₱600 a day — January 24 days, February 24, March 24,
-- April 13 (85 days, ₱51,000). Entered as HR's changes in the 13th Month
-- module (split per cut-off); May–December stay as computed from the payroll,
-- so December fills in once its payroll is generated.
-- Running it again sets the same figures.
insert into thirteenth_month_entries (year, employee_id, months, updated_by, updated_at)
values (2026, 'emp-063',
        '{"1": {"b1": 7200, "l1": 0, "b2": 7200, "l2": 0},
          "2": {"b1": 7200, "l1": 0, "b2": 7200, "l2": 0},
          "3": {"b1": 7200, "l1": 0, "b2": 7200, "l2": 0},
          "4": {"b1": 7800, "l1": 0, "b2": 0, "l2": 0}}'::jsonb,
        'Evangelista - Sheena - A.', now())
on conflict (year, employee_id) do update
  set months = thirteenth_month_entries.months || excluded.months,
      updated_by = excluded.updated_by, updated_at = now();

select year, employee_id, months from thirteenth_month_entries where year = 2026 and employee_id = 'emp-063';
