-- =============================================================================
-- Shantahl HRIS — phase 109: VL used and balance on the 13th month slip
--
--   * thirteenth_month_entries.vl_record: the employee's VL for the year, shown
--     on page 2 of their 13th month slip — VL used per cut-off, and per half
--     year the credits, used and balance, plus the remaining VL.
--     {"cut": [[1-15, 16-end] x 12], "h1": {credits, used, balance},
--      "h2": {...}, "remaining": n}
--   * No new table: the existing Row Level Security of thirteenth_month_entries
--     applies (HR / payroll edit; employees see only the slip HR shares).
--
-- Safe to run any time, and safe to re-run.
-- =============================================================================

alter table thirteenth_month_entries add column if not exists vl_record jsonb;
