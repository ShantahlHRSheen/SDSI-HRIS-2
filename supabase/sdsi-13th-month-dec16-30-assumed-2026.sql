-- SDSI 2026 13th month: assume everyone on the list is present the whole
-- Dec 16-30 cut-off (9 working days), since that payroll isn't made yet.
--   Daily-paid:   9 x the daily rate paid on Dec 1-15
--   Monthly-paid: the same half-month basic as Dec 1-15
--   Wendie Halog and Charmaine Bumanlag (maternity): 9 x 691 / 9 x 671
-- Sets December 2nd cut-off basic (b2) and lates (l2 = 0) only; other months untouched.
-- Note: this assumed figure stays in place even after the real Dec 16-30 payroll
-- is generated, until it is cleared or edited on the 13th Month page.
with v(employee_id, b2) as (values
  ('emp-013', 5310.00), -- Acosta, Angela: 9 x 590
  ('emp-042', 5310.00), -- Alfonso, Reynalyn: 9 x 590
  ('emp-039', 6462.00), -- Aling, Ara Juniella Via: 9 x 718
  ('emp-064', 4500.00), -- Amestoso, Jemima: 9 x 500
  ('emp-043', 5310.00), -- Asuncion, Cherry Ann: 9 x 590
  ('7b0fc725-f1ad-4cfe-88aa-39d5b19b8ce5', 5310.00), -- AURE, CHRISTIAN JASON: 9 x 590
  ('emp-005', 10000.00), -- Barlinan, Maricris: half-month basic
  ('emp-065', 4545.00), -- Bato, Daniel: 9 x 505
  ('emp-057', 5238.00), -- BERSABAL, JOBER: 9 x 582
  ('emp-010', 5310.00), -- Bulaclac, Erika Grace: 9 x 590
  ('emp-008', 6039.00), -- Bumanlag, Charmaine (maternity): 9 x 671
  ('emp-006', 5310.00), -- Caluya, Abigail: 9 x 590
  ('emp-034', 5310.00), -- Cañas, Jerome: 9 x 590
  ('emp-014', 5310.00), -- Carreon, Erwin: 9 x 590
  ('emp-054', 6462.00), -- Castillo, Jemuel: 9 x 718
  ('emp-044', 5310.00), -- De Dios, Jomari: 9 x 590
  ('emp-062', 5991.93), -- De Sosa, Gretchen: 9 x 665.77
  ('04de235f-e05f-426a-842a-3f6109d5ae8a', 5310.00), -- DELA CRUZ, FRANK JONH PAUL: 9 x 590
  ('emp-023', 5310.00), -- DEMALIWAT, MICHAEL JOHN: 9 x 590
  ('emp-022', 9716.04), -- DOMECILLO, ROMELITO: half-month basic
  ('emp-012', 6507.00), -- Evangelista, Sheena: 9 x 723
  ('emp-053', 6462.00), -- Flores, Dayanara: 9 x 718
  ('emp-035', 5454.00), -- Garcia, Loribel: 9 x 606
  ('48387188-d601-43e9-8192-d15d3fc4292d', 5310.00), -- Garcia, Shane: 9 x 590
  ('emp-029', 5310.00), -- GONZALEZ, Jennifer: 9 x 590
  ('emp-067', 5805.00), -- Guinto, Jebeth: 9 x 645
  ('emp-007', 6219.00), -- Halog, Wendie (maternity): 9 x 691
  ('emp-015', 6219.00), -- Iglesia, SARAH MEI: 9 x 691
  ('emp-051', 6687.00), -- JABA, MA. ABEGAIL FATIMA: 9 x 743
  ('emp-002', 25000.00), -- Japitan, Junrey: half-month basic
  ('emp-058', 6129.00), -- Japitan, Karlou James: 9 x 681
  ('emp-017', 6219.00), -- Japitan, Mae: 9 x 691
  ('emp-045', 10000.00), -- Leonardo, Marlyn: half-month basic
  ('emp-046', 5310.00), -- Longalong, Ronnel: 9 x 590
  ('emp-037', 9000.00), -- Lugtu, Ronald: half-month basic
  ('emp-001', 37500.00), -- Magdadaro, Lowel: half-month basic
  ('emp-003', 25000.00), -- Magdadaro, Mark Anthony: half-month basic
  ('emp-004', 17500.00), -- Magdadaro, Sheilah: half-month basic
  ('emp-059', 5238.00), -- Malasa, Ricky: 9 x 582
  ('emp-068', 4725.00), -- Mogato, Catherine: 9 x 525
  ('emp-018', 5310.00), -- Mongcal, MHARBEE: 9 x 590
  ('emp-048', 6219.00), -- Nucom, Jaimie: 9 x 691
  ('emp-036', 5310.00), -- Pangilinan, Arnie: 9 x 590
  ('emp-038', 10000.00), -- Papa, John Paul Michael: half-month basic
  ('2c2f9b76-f318-4e8b-9d3a-e9d1a30ea271', 5268.83), -- PEDRANO, CIELITO: half-month basic
  ('emp-060', 6331.50), -- Pedrano, Mary Jane: 9 x 703.5
  ('emp-056', 6462.00), -- Riomalos, Clover: 9 x 718
  ('emp-030', 5310.00), -- Rivera, CHARM JIREH: 9 x 590
  ('emp-020', 9716.04), -- Rosales, Chester: half-month basic
  ('emp-049', 5310.00), -- Santarina, Felix Ardee: 9 x 590
  ('emp-011', 6507.00), -- Santarina, Joan Mariette: 9 x 723
  ('emp-021', 9716.04), -- Segovia, Randel: half-month basic
  ('emp-009', 5310.00), -- Surigao, Kathleen: 9 x 590
  ('emp-061', 5661.00), -- Talisic, Leonilyn: 9 x 629
  ('emp-066', 4995.00), -- VILLAMOR, CHARLES BRYAN: 9 x 555
  ('emp-050', 5310.00) -- Yamakawa, ANGELO DAIKI: 9 x 590
)
insert into thirteenth_month_entries (year, employee_id, months, updated_by, updated_at)
select 2026, employee_id, jsonb_build_object('12', jsonb_build_object('b2', b2, 'l2', 0)),
       'Evangelista - Sheena - A.', now()
  from v
on conflict (year, employee_id) do update
  set months = thirteenth_month_entries.months
             || jsonb_build_object('12', coalesce(thirteenth_month_entries.months->'12', '{}'::jsonb)
                                         || (excluded.months->'12')),
      updated_by = excluded.updated_by,
      updated_at = now();

select count(*) as employees, sum((months->'12'->>'b2')::numeric) as total_dec16_30_basic
  from thirteenth_month_entries
 where year = 2026 and months->'12' ? 'b2';
