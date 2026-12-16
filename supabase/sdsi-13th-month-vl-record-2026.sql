-- SDSI 2026 13th month: each employee's VL used and balance, for page 2 of
-- their 13th month slip, from HR's "Unused VL 2026" file (as of Dec 15, 2026,
-- incl. leave filed for Dec 16-31). Needs migrate_phase109_thirteenth_month_vl_record.sql.
-- Only vl_record is set; everything else stays as it is.
with v(employee_id, rec) as (values
  ('emp-013', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":0,"used":0,"balance":0},"h2":{"credits":0,"used":0,"balance":0},"remaining":0}'), -- Acosta, Angela
  ('emp-042', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,2]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":2,"balance":0.5},"remaining":3}'), -- Alfonso, Reynalyn S.
  ('emp-039', '{"cut":[[0,0],[0,0],[0,1],[0,1],[1,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":3,"balance":-0.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":2}'), -- Aling, Ara Juniella Via B.
  ('emp-064', '{"cut":[[0,0],[0,0],[0,0],[0,2],[0,0],[0,0],[0,1],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":2,"balance":0.5},"h2":{"credits":2.5,"used":1,"balance":1.5},"remaining":2}'), -- Amestoso, Jemima
  ('emp-043', '{"cut":[[0,0],[0,0],[0,1],[0,1.5],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":2.5,"balance":0},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":2.5}'), -- Asuncion, Cherry Ann M.
  ('7b0fc725-f1ad-4cfe-88aa-39d5b19b8ce5', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":0,"used":0,"balance":0},"h2":{"credits":0,"used":0,"balance":0},"remaining":0}'), -- Aure, Christian Jason
  ('emp-005', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":5}'), -- Barlinan, Maricris
  ('emp-065', '{"cut":[[0,0],[0,0],[0,1],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":1,"balance":1.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":4}'), -- Bato, Daniel
  ('emp-057', '{"cut":[[0,0],[0,0],[0,1],[0,0],[0,0],[0,0],[0,2.5],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":1,"balance":1.5},"h2":{"credits":2.5,"used":2.5,"balance":0},"remaining":1.5}'), -- Bersabal, Jober J.
  ('emp-010', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,2]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":2,"balance":0.5},"remaining":3}'), -- Bulaclac, Erika Grace
  ('emp-008', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[1,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":1,"balance":1.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":4}'), -- Bumanlag, Charmaine P.
  ('emp-006', '{"cut":[[0,0],[0,0],[2.5,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,2.5]],"h1":{"credits":2.5,"used":2.5,"balance":0},"h2":{"credits":2.5,"used":2.5,"balance":0},"remaining":0}'), -- Caluya, Abigail
  ('dd70981c-78ff-48d8-9b66-d4df8036c6c1', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":0,"used":0,"balance":0},"h2":{"credits":0,"used":0,"balance":0},"remaining":0}'), -- Camposo, Marissa
  ('emp-014', '{"cut":[[0,0],[0,0],[2.5,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,2.5]],"h1":{"credits":2.5,"used":2.5,"balance":0},"h2":{"credits":2.5,"used":2.5,"balance":0},"remaining":0}'), -- Carreon, Erwin B.
  ('emp-054', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":5}'), -- Castillo, Jemuel N.
  ('emp-034', '{"cut":[[0,0],[0,2],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":2,"balance":0.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":3}'), -- Cañas, Jerome M.
  ('emp-044', '{"cut":[[0,1],[0,0],[0,0],[1,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[2.5,0],[0,0]],"h1":{"credits":2.5,"used":2,"balance":0.5},"h2":{"credits":2.5,"used":2.5,"balance":0},"remaining":0.5}'), -- De Dios, Jomari M.
  ('emp-062', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":0,"used":0,"balance":0},"h2":{"credits":0,"used":0,"balance":0},"remaining":0}'), -- De Sosa, Gretchen A.
  ('emp-023', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":5}'), -- Demaliwat, Michael John C.
  ('emp-022', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":5}'), -- Domecillo, Romelito
  ('emp-012', '{"cut":[[0,0],[2,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":2,"balance":0.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":3}'), -- Evangelista, Sheena A.
  ('emp-053', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":5}'), -- Flores, Dayanara S.
  ('emp-063', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":5}'), -- Francisco, Rhea
  ('emp-035', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[2,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":2,"balance":0.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":3}'), -- Garcia, Loribel
  ('48387188-d601-43e9-8192-d15d3fc4292d', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":0,"used":0,"balance":0},"h2":{"credits":0,"used":0,"balance":0},"remaining":0}'), -- Garcia, Shane
  ('emp-029', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":0,"used":0,"balance":0},"h2":{"credits":0,"used":0,"balance":0},"remaining":0}'), -- Gonzalez, Jennifer
  ('emp-067', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,2],[0,0],[0,2],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":2,"balance":0.5},"h2":{"credits":2.5,"used":2,"balance":0.5},"remaining":1}'), -- Guinto, Jebeth L.
  ('emp-007', '{"cut":[[0,0],[1,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":1,"balance":1.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":4}'), -- Halog, Wendie
  ('emp-015', '{"cut":[[0,0],[0,0],[2.5,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,1],[0,0]],"h1":{"credits":2.5,"used":2.5,"balance":0},"h2":{"credits":2.5,"used":1,"balance":1.5},"remaining":1.5}'), -- Iglesia, Sarah Mei M.
  ('emp-027', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":0,"used":0,"balance":0},"h2":{"credits":0,"used":0,"balance":0},"remaining":0}'), -- Ignacio, Michelle
  ('emp-051', '{"cut":[[0,0],[0,0],[0,0],[0,0],[1,0],[0,0],[0,1],[0,0],[0,1],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":1,"balance":1.5},"h2":{"credits":2.5,"used":2,"balance":0.5},"remaining":2}'), -- Jaba, Ma. Abegail Fatima A.
  ('emp-002', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":5}'), -- Japitan, Junrey M.
  ('emp-058', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,2.5],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":2.5,"balance":0},"remaining":2.5}'), -- Japitan, Karlou James A.
  ('emp-017', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":5}'), -- Japitan, Mae A.
  ('emp-045', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":5}'), -- Leonardo, Marlyn C.
  ('emp-046', '{"cut":[[0,2.5],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":2.5,"balance":0},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":2.5}'), -- Longalong, Ronnel
  ('emp-037', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,1],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":1,"balance":1.5},"remaining":4}'), -- Lugtu, Ronald P.
  ('emp-001', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":5}'), -- Magdadaro, Lowel B.
  ('emp-003', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":5}'), -- Magdadaro, Mark Anthony B.
  ('emp-004', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":5}'), -- Magdadaro, Sheilah A.
  ('emp-059', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,1],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":1,"balance":1.5},"remaining":4}'), -- Malasa, Ricky A.
  ('emp-068', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":5}'), -- Mogato, Catherine
  ('emp-018', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0.75],[0.75,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":1.5,"balance":1},"remaining":3.5}'), -- Mongcal, Mharbee A.
  ('emp-048', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":5}'), -- Nucom, Jaimie S.
  ('emp-036', '{"cut":[[0,0],[1,0],[0,0],[0,0],[1,0],[0,0],[0,0],[0,0],[0,2],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":2,"balance":0.5},"h2":{"credits":2.5,"used":2,"balance":0.5},"remaining":1}'), -- Pangilinan, Arnie P.
  ('emp-038', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":5}'), -- Papa, John Paul Michael R.
  ('2c2f9b76-f318-4e8b-9d3a-e9d1a30ea271', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":5}'), -- Pedrano, Cielito R.
  ('emp-060', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[1,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":1,"balance":1.5},"remaining":4}'), -- Pedrano, Mary Jane M.
  ('emp-056', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,1],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":1,"balance":1.5},"remaining":4}'), -- Riomalos, Clover Q.
  ('emp-030', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":0,"used":0,"balance":0},"h2":{"credits":0,"used":0,"balance":0},"remaining":0}'), -- Rivera, Charm Jireh
  ('emp-020', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":5}'), -- Rosales, Chester
  ('emp-049', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":5}'), -- Santarina, Felix Ardee
  ('emp-011', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":5}'), -- Santarina, Joan Mariette O.
  ('emp-021', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":5}'), -- Segovia, Randel B.
  ('emp-009', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[1,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,2]],"h1":{"credits":2.5,"used":1,"balance":1.5},"h2":{"credits":2.5,"used":2,"balance":0.5},"remaining":2}'), -- Surigao, Kathleen Q.
  ('emp-061', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":5}'), -- Talisic, Leonilyn J.
  ('emp-066', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":0,"used":0,"balance":0},"h2":{"credits":0,"used":0,"balance":0},"remaining":0}'), -- Villamor, Charles Bryan
  ('emp-050', '{"cut":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"h1":{"credits":2.5,"used":0,"balance":2.5},"h2":{"credits":2.5,"used":0,"balance":2.5},"remaining":5}')  -- Yamakawa, Angelo Daiki
)
insert into thirteenth_month_entries (year, employee_id, vl_record, updated_by, updated_at)
select 2026, employee_id, rec::jsonb, 'Evangelista - Sheena - A.', now() from v
on conflict (year, employee_id) do update
  set vl_record = excluded.vl_record, updated_by = excluded.updated_by, updated_at = now();

select count(*) as employees, sum((vl_record->>'remaining')::numeric) as remaining_vl
  from thirteenth_month_entries where year = 2026 and vl_record is not null;
