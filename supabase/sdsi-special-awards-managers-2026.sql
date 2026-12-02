-- SDSI: the 2026 special awards for the four managers (Managerial form).
--   * Leadership Excellence Award — all four
--   * Innovation Award — Sheena A. Evangelista (HR Manager)
--   * Innovation and Problem Solving Award — Maricris Barlinan (CFO)
--   * Proactive Leader Award — Marlyn C. Leonardo (Operations Manager)
-- HR can edit the wording later in Performance Evaluations > Special awards.
-- Needs migrate_phase102_special_awards.sql. Running it again adds nothing (fixed ids).

insert into special_awards (id, employee_id, employee_name, award, description, wording, period, created_by)
values
  ('sa-2026-lea-emp-012', 'emp-012', 'Sheena A. Evangelista', 'Leadership Excellence Award', 'Managerial award', 'Your exemplary leadership, sound judgment, and unwavering commitment to your team and to the Company''s goals have guided your department to success and inspired everyone you lead', '2026', 'emp-012'),
  ('sa-2026-lea-emp-011', 'emp-011', 'Joan Mariette O. Santarina', 'Leadership Excellence Award', 'Managerial award', 'Your exemplary leadership, sound judgment, and unwavering commitment to your team and to the Company''s goals have guided your department to success and inspired everyone you lead', '2026', 'emp-012'),
  ('sa-2026-lea-emp-005', 'emp-005', 'Maricris Barlinan', 'Leadership Excellence Award', 'Managerial award', 'Your exemplary leadership, sound judgment, and unwavering commitment to your team and to the Company''s goals have guided your department to success and inspired everyone you lead', '2026', 'emp-012'),
  ('sa-2026-lea-emp-045', 'emp-045', 'Marlyn C. Leonardo', 'Leadership Excellence Award', 'Managerial award', 'Your exemplary leadership, sound judgment, and unwavering commitment to your team and to the Company''s goals have guided your department to success and inspired everyone you lead', '2026', 'emp-012'),
  ('sa-2026-inn-emp-012', 'emp-012', 'Sheena A. Evangelista', 'Innovation Award', 'Managerial award', 'Your creativity and initiative in introducing new ideas, systems and better ways of working, including modernizing the Company''s HR processes, have made a lasting positive impact on the whole organization', '2026', 'emp-012'),
  ('sa-2026-ips-emp-005', 'emp-005', 'Maricris Barlinan', 'Innovation and Problem Solving Award', 'Managerial award', 'Your creative solutions and sound judgment in resolving complex financial challenges, and your initiative in improving the Company''s finance processes, have strengthened the organization', '2026', 'emp-012'),
  ('sa-2026-pro-emp-045', 'emp-045', 'Marlyn C. Leonardo', 'Proactive Leader Award', 'Managerial award', 'Your initiative in anticipating challenges and acting on them before they arise, and your hands-on support to the branches and teams you lead, have kept the Company''s operations running smoothly', '2026', 'emp-012')
on conflict (id) do nothing;

select employee_name, award from special_awards where id like 'sa-2026-%' order by employee_name, award;
