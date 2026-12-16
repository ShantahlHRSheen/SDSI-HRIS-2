-- SDSI: link the voucher lines paid to "Maricris Imperial" (Accounting) to her
-- employee record (emp-069), so they show under her My Payslips (Voucher Payslips).
-- 8 lines, Sep 16 - Dec 15, 2026. Only lines with no employee linked are changed.
update department_voucher_lines
   set employee_id = 'emp-069'
 where employee_id is null
   and lower(trim(payee_name)) = 'maricris imperial';

select count(*) as lines, sum(amount) as total
  from department_voucher_lines where employee_id = 'emp-069';
