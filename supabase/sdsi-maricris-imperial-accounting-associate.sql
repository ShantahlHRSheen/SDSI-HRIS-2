-- SDSI: Maricris Imperial (emp-069) is an Accounting Associate. Her position,
-- "Accounting Reliever", was made for her only (no one else has it), so it's
-- renamed; her record and everything that shows her position follow.
update positions set title = 'Accounting Associate' where id = 'ps-accounting-reliever-48';

select e.id, e.first_name, e.last_name, p.title
  from employees e join positions p on p.id = e.position_id
 where e.id = 'emp-069';
