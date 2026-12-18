-- SDSI: Most Punctual Award (2026), given by HR to five more employees, as
-- special awards (the HRIS-computed winner, Reynalyn S. Alfonso, is unchanged).
-- HR can edit the wording in Performance Evaluations > Special awards.
-- Needs migrate_phase102_special_awards.sql. Running it again adds nothing (fixed ids).

insert into special_awards (id, employee_id, employee_name, award, description, wording, period, created_by)
values
  ('sa-2026-mpa-emp-011', 'emp-011', 'Joan Mariette O. Santarina', 'Most Punctual Award', 'Added by HR', 'You consistently reported to work on time throughout the year, setting an example of discipline and reliability for everyone', '2026', 'emp-012'),
  ('sa-2026-mpa-emp-049', 'emp-049', 'Felix Ardee Santarina', 'Most Punctual Award', 'Added by HR', 'You consistently reported to work on time throughout the year, setting an example of discipline and reliability for everyone', '2026', 'emp-012'),
  ('sa-2026-mpa-emp-013', 'emp-013', 'Angela Acosta', 'Most Punctual Award', 'Added by HR', 'You consistently reported to work on time throughout the year, setting an example of discipline and reliability for everyone', '2026', 'emp-012'),
  ('sa-2026-mpa-emp-044', 'emp-044', 'Jomari M. De Dios', 'Most Punctual Award', 'Added by HR', 'You consistently reported to work on time throughout the year, setting an example of discipline and reliability for everyone', '2026', 'emp-012'),
  ('sa-2026-mpa-emp-046', 'emp-046', 'Ronnel Longalong', 'Most Punctual Award', 'Added by HR', 'You consistently reported to work on time throughout the year, setting an example of discipline and reliability for everyone', '2026', 'emp-012')
on conflict (id) do nothing;

select employee_name, award from special_awards where id like 'sa-2026-mpa-%' order by employee_name;
