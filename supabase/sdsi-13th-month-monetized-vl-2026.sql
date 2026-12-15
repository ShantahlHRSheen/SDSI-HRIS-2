-- SDSI: 2026 13th month — Monetized VL days = REMAINING VL from HR's
-- "Unused VL 2026" sheet (whole-year VL credits less VL used; 0 if negative),
-- for the 58 employees in it. Only the VL days are set; the months,
-- the daily rate and the rest stay as they are. Running it again sets the same.
insert into thirteenth_month_entries (year, employee_id, vl_days, updated_by, updated_at)
values
  (2026, 'emp-013', 0, 'Evangelista - Sheena - A.', now()),  -- Acosta, Angela
  (2026, 'emp-042', 3, 'Evangelista - Sheena - A.', now()),  -- Alfonso, Reynalyn S.
  (2026, 'emp-039', 2, 'Evangelista - Sheena - A.', now()),  -- Aling, Ara Juniella Via B.
  (2026, 'emp-064', 2, 'Evangelista - Sheena - A.', now()),  -- Amestoso, Jemima
  (2026, 'emp-043', 2.5, 'Evangelista - Sheena - A.', now()),  -- Asuncion, Cherry Ann M.
  (2026, '7b0fc725-f1ad-4cfe-88aa-39d5b19b8ce5', 0, 'Evangelista - Sheena - A.', now()),  -- Aure, Christian Jason
  (2026, 'emp-005', 5, 'Evangelista - Sheena - A.', now()),  -- Barlinan, Maricris
  (2026, 'emp-065', 4, 'Evangelista - Sheena - A.', now()),  -- Bato, Daniel
  (2026, 'emp-057', 1.5, 'Evangelista - Sheena - A.', now()),  -- Bersabal, Jober J.
  (2026, 'emp-010', 3, 'Evangelista - Sheena - A.', now()),  -- Bulaclac, Erika Grace
  (2026, 'emp-008', 4, 'Evangelista - Sheena - A.', now()),  -- Bumanlag, Charmaine P.
  (2026, 'emp-006', 0, 'Evangelista - Sheena - A.', now()),  -- Caluya, Abigail
  (2026, 'dd70981c-78ff-48d8-9b66-d4df8036c6c1', 0, 'Evangelista - Sheena - A.', now()),  -- Camposo, Marissa
  (2026, 'emp-014', 0, 'Evangelista - Sheena - A.', now()),  -- Carreon, Erwin B.
  (2026, 'emp-054', 5, 'Evangelista - Sheena - A.', now()),  -- Castillo, Jemuel N.
  (2026, 'emp-034', 3, 'Evangelista - Sheena - A.', now()),  -- Cañas, Jerome M.
  (2026, 'emp-044', 0.5, 'Evangelista - Sheena - A.', now()),  -- De Dios, Jomari M.
  (2026, 'emp-062', 0, 'Evangelista - Sheena - A.', now()),  -- De Sosa, Gretchen A.
  (2026, 'emp-023', 5, 'Evangelista - Sheena - A.', now()),  -- Demaliwat, Michael John C.
  (2026, 'emp-022', 5, 'Evangelista - Sheena - A.', now()),  -- Domecillo, Romelito
  (2026, 'emp-012', 3, 'Evangelista - Sheena - A.', now()),  -- Evangelista, Sheena A.
  (2026, 'emp-053', 5, 'Evangelista - Sheena - A.', now()),  -- Flores, Dayanara S.
  (2026, 'emp-063', 5, 'Evangelista - Sheena - A.', now()),  -- Francisco, Rhea
  (2026, 'emp-035', 3, 'Evangelista - Sheena - A.', now()),  -- Garcia, Loribel
  (2026, '48387188-d601-43e9-8192-d15d3fc4292d', 0, 'Evangelista - Sheena - A.', now()),  -- Garcia, Shane
  (2026, 'emp-029', 0, 'Evangelista - Sheena - A.', now()),  -- Gonzalez, Jennifer
  (2026, 'emp-067', 1, 'Evangelista - Sheena - A.', now()),  -- Guinto, Jebeth L.
  (2026, 'emp-007', 4, 'Evangelista - Sheena - A.', now()),  -- Halog, Wendie
  (2026, 'emp-015', 1.5, 'Evangelista - Sheena - A.', now()),  -- Iglesia, Sarah Mei M.
  (2026, 'emp-027', 0, 'Evangelista - Sheena - A.', now()),  -- Ignacio, Michelle
  (2026, 'emp-051', 2, 'Evangelista - Sheena - A.', now()),  -- Jaba, Ma. Abegail Fatima A.
  (2026, 'emp-002', 5, 'Evangelista - Sheena - A.', now()),  -- Japitan, Junrey M.
  (2026, 'emp-058', 2.5, 'Evangelista - Sheena - A.', now()),  -- Japitan, Karlou James A.
  (2026, 'emp-017', 5, 'Evangelista - Sheena - A.', now()),  -- Japitan, Mae A.
  (2026, 'emp-045', 5, 'Evangelista - Sheena - A.', now()),  -- Leonardo, Marlyn C.
  (2026, 'emp-046', 2.5, 'Evangelista - Sheena - A.', now()),  -- Longalong, Ronnel
  (2026, 'emp-037', 4, 'Evangelista - Sheena - A.', now()),  -- Lugtu, Ronald P.
  (2026, 'emp-001', 5, 'Evangelista - Sheena - A.', now()),  -- Magdadaro, Lowel B.
  (2026, 'emp-003', 5, 'Evangelista - Sheena - A.', now()),  -- Magdadaro, Mark Anthony B.
  (2026, 'emp-004', 5, 'Evangelista - Sheena - A.', now()),  -- Magdadaro, Sheilah A.
  (2026, 'emp-059', 4, 'Evangelista - Sheena - A.', now()),  -- Malasa, Ricky A.
  (2026, 'emp-068', 5, 'Evangelista - Sheena - A.', now()),  -- Mogato, Catherine
  (2026, 'emp-018', 3.5, 'Evangelista - Sheena - A.', now()),  -- Mongcal, Mharbee A.
  (2026, 'emp-048', 5, 'Evangelista - Sheena - A.', now()),  -- Nucom, Jaimie S.
  (2026, 'emp-036', 1, 'Evangelista - Sheena - A.', now()),  -- Pangilinan, Arnie P.
  (2026, 'emp-038', 5, 'Evangelista - Sheena - A.', now()),  -- Papa, John Paul Michael R.
  (2026, '2c2f9b76-f318-4e8b-9d3a-e9d1a30ea271', 5, 'Evangelista - Sheena - A.', now()),  -- Pedrano, Cielito R.
  (2026, 'emp-060', 4, 'Evangelista - Sheena - A.', now()),  -- Pedrano, Mary Jane M.
  (2026, 'emp-056', 4, 'Evangelista - Sheena - A.', now()),  -- Riomalos, Clover Q.
  (2026, 'emp-030', 0, 'Evangelista - Sheena - A.', now()),  -- Rivera, Charm Jireh
  (2026, 'emp-020', 5, 'Evangelista - Sheena - A.', now()),  -- Rosales, Chester
  (2026, 'emp-049', 5, 'Evangelista - Sheena - A.', now()),  -- Santarina, Felix Ardee
  (2026, 'emp-011', 5, 'Evangelista - Sheena - A.', now()),  -- Santarina, Joan Mariette O.
  (2026, 'emp-021', 5, 'Evangelista - Sheena - A.', now()),  -- Segovia, Randel B.
  (2026, 'emp-009', 2, 'Evangelista - Sheena - A.', now()),  -- Surigao, Kathleen Q.
  (2026, 'emp-061', 5, 'Evangelista - Sheena - A.', now()),  -- Talisic, Leonilyn J.
  (2026, 'emp-066', 0, 'Evangelista - Sheena - A.', now()),  -- Villamor, Charles Bryan
  (2026, 'emp-050', 5, 'Evangelista - Sheena - A.', now())  -- Yamakawa, Angelo Daiki
on conflict (year, employee_id) do update set vl_days = excluded.vl_days, updated_by = excluded.updated_by, updated_at = now();

select count(*) as employees, sum(vl_days) as monetized_vl_days from thirteenth_month_entries
 where year = 2026 and employee_id in ('emp-013', 'emp-042', 'emp-039', 'emp-064', 'emp-043', '7b0fc725-f1ad-4cfe-88aa-39d5b19b8ce5', 'emp-005', 'emp-065', 'emp-057', 'emp-010', 'emp-008', 'emp-006', 'dd70981c-78ff-48d8-9b66-d4df8036c6c1', 'emp-014', 'emp-054', 'emp-034', 'emp-044', 'emp-062', 'emp-023', 'emp-022', 'emp-012', 'emp-053', 'emp-063', 'emp-035', '48387188-d601-43e9-8192-d15d3fc4292d', 'emp-029', 'emp-067', 'emp-007', 'emp-015', 'emp-027', 'emp-051', 'emp-002', 'emp-058', 'emp-017', 'emp-045', 'emp-046', 'emp-037', 'emp-001', 'emp-003', 'emp-004', 'emp-059', 'emp-068', 'emp-018', 'emp-048', 'emp-036', 'emp-038', '2c2f9b76-f318-4e8b-9d3a-e9d1a30ea271', 'emp-060', 'emp-056', 'emp-030', 'emp-020', 'emp-049', 'emp-011', 'emp-021', 'emp-009', 'emp-061', 'emp-066', 'emp-050');
