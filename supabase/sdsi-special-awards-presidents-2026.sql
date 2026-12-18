-- SDSI: Excellence in Business Leadership Award (2026) for the Business Unit
-- Presidents Junrey M. Japitan (Cosmetics) and Mark Anthony B. Magdadaro (Darofy).
-- HR can edit the wording in Performance Evaluations > Special awards.
-- Needs migrate_phase102_special_awards.sql. Running it again adds nothing (fixed ids).

insert into special_awards (id, employee_id, employee_name, award, description, wording, period, created_by)
values
  ('sa-2026-ebl-emp-002', 'emp-002', 'Junrey M. Japitan', 'Excellence in Business Leadership Award', 'For steering the Cosmetics business unit to growth', 'Your vision, sound decisions, and steadfast leadership have steered the Cosmetics business unit to growth, creating opportunities for our people and strengthening the Company''s future', '2026', 'emp-012'),
  ('sa-2026-ebl-emp-003', 'emp-003', 'Mark Anthony B. Magdadaro', 'Excellence in Business Leadership Award', 'For steering the Darofy business unit to growth', 'Your vision, sound decisions, and steadfast leadership have steered the Darofy business unit to growth, creating opportunities for our people and strengthening the Company''s future', '2026', 'emp-012')
on conflict (id) do nothing;

select employee_name, award from special_awards where id like 'sa-2026-ebl-%' order by employee_name;
