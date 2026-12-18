-- SDSI: Maricris Imperial (emp-069) is a regular employee (per HR, Dec 18, 2026),
-- Accounting Associate since October 2026. The date regularized isn't set here —
-- enter it on her profile if there is one.
update employees set employment_status = 'regular' where id = 'emp-069';

select id, first_name, last_name, employment_status, date_hired from employees where id = 'emp-069';
