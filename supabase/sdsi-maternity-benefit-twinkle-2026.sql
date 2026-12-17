-- SDSI: SSS Maternity Benefit voucher for Twinkle Ann Marayag (emp-047), as an
-- HR draft (status 'hr'): HR reviews it on the Maternity Benefit page and sends
-- it for checking. Same signers as Wendie Halog's voucher.
--   Leave from Dec 18, 2026 (105 days, live birth); date of contingency set to
--   Dec 18, 2026 — change it to the actual delivery date once known.
--   12 months before the semester (Jul 2025 - Jun 2026): MSC 14,500 (Jan-Mar 2026),
--   15,500 (Apr-Jun 2026); Jul-Dec 2025 not in the HRIS (0 here - fill in if known).
--   SSS benefit 90,000 / 180 = 500 x 105 = 52,500.00
--   Full pay 16,562.90 x 3.5 = 57,970.15 -> salary differential 5,470.15
--   Less SSS 2,887.50, PhilHealth 1,449.25, Pag-IBIG 700.00 = 5,036.75
--   Net 52,933.40
insert into maternity_benefits (id, employee_id, employee_name, status, data, net_amount, created_by,
                                check_id, check_name, approve1_id, approve1_name, approve2_id, approve2_name, release_id, release_name)
values ('mb-twinkle-marayag-2026', 'emp-047', 'Twinkle Ann Marayag', 'hr',
        '{"employeeName":"Twinkle Ann Marayag","position":"Logistics Staff","description":"Maternity Benefit","kind":"live_birth","deliveryDate":"2026-12-18","payBasis":"monthly","dailyRate":590,"workingDays":26,"monthlySalary":16562.9,"months":[{"month":"2025-07","msc":0},{"month":"2025-08","msc":0},{"month":"2025-09","msc":0},{"month":"2025-10","msc":0},{"month":"2025-11","msc":0},{"month":"2025-12","msc":0},{"month":"2026-01","msc":14500},{"month":"2026-02","msc":14500},{"month":"2026-03","msc":14500},{"month":"2026-04","msc":15500},{"month":"2026-05","msc":15500},{"month":"2026-06","msc":15500}],"deductions":[{"label":"SSS Contribution for 3.5 months","amount":2887.5},{"label":"PhilHealth Contribution for 3.5 months","amount":1449.25},{"label":"HDMF Contribution for 3.5 months","amount":700}],"netAmount":52933.4,"signers":{"hr":{"name":"Sheena A. Evangelista","title":"HR Manager"},"check":{"name":"Maricris Barlinan","title":"Chief Finance Officer"},"approve1":{"name":"Sheilah A. Magdadaro","title":"Vice Chairperson"},"approve2":{"name":"Junrey M. Japitan","title":"CEO"},"release":{"name":"Joan Mariette O. Santarina","title":"Corporate Treasurer"},"receive":{"name":"","title":""}}}'::jsonb,
        52933.40, 'emp-012',
        'emp-005', 'Maricris Barlinan', 'emp-004', 'Sheilah A. Magdadaro', 'emp-002', 'Junrey M. Japitan', 'emp-011', 'Joan Mariette O. Santarina')
on conflict (id) do nothing;

select id, employee_name, status, net_amount, data->>'deliveryDate' as contingency from maternity_benefits where id = 'mb-twinkle-marayag-2026';
