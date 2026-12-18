-- SDSI: Twinkle Ann Marayag's Maternity Benefit voucher (HR draft): expected
-- delivery January 18, 2027 (leave from Dec 18, 2026, 105 days).
--   Semester of contingency: Oct 2026 - Mar 2027 -> the 12 months before it:
--   Oct 2025 - Sep 2026. MSC 14,000 (Oct 2025), 14,500 (Nov 2025 - Mar 2026),
--   15,500 (Apr - Sep 2026).
--   6 highest: 6 x 15,500 = 93,000 / 180 = 516.67 x 105 = 54,250.35 (SSS benefit)
--   Full pay 53,862.03 is lower -> no salary differential.
--   Less contributions 4,759.06 -> net 49,491.29
update maternity_benefits
   set data = data || jsonb_build_object(
         'deliveryDate', '2027-01-18',
         'months', '[
           {"month":"2025-10","msc":14000},{"month":"2025-11","msc":14500},{"month":"2025-12","msc":14500},
           {"month":"2026-01","msc":14500},{"month":"2026-02","msc":14500},{"month":"2026-03","msc":14500},
           {"month":"2026-04","msc":15500},{"month":"2026-05","msc":15500},{"month":"2026-06","msc":15500},
           {"month":"2026-07","msc":15500},{"month":"2026-08","msc":15500},{"month":"2026-09","msc":15500}]'::jsonb,
         'netAmount', 49491.29),
       net_amount = 49491.29
 where id = 'mb-twinkle-marayag-2026' and status = 'hr';

select id, status, net_amount, data->>'deliveryDate' as delivery from maternity_benefits where id = 'mb-twinkle-marayag-2026';
