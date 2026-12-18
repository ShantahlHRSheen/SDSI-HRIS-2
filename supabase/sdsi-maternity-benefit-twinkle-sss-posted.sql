-- SDSI: Twinkle Ann Marayag's Maternity Benefit voucher (HR draft), with her
-- SSS premiums as posted (per HR, from My.SSS), 15% of the MSC:
--   April 2026: 2,175.00 -> MSC 14,500
--   May - October 2026: 2,325.00 (+ 30 EC) -> MSC 15,500
-- Delivery Jan 18, 2027 -> the 12 months before the semester: Oct 2025 - Sep 2026.
--   6 highest: 5 x 15,500 (May - Sep) + 14,500 = 92,000 / 180 = 511.11 x 105 = 53,666.55
--   Full pay 53,862.03 -> salary differential 195.48 (company)
--   Less contributions 4,759.06 -> net 49,102.97
update maternity_benefits
   set data = jsonb_set(data, '{months}', (
                select jsonb_agg(case when e->>'month' = '2026-04' then jsonb_set(e, '{msc}', '14500') else e end order by ord)
                  from jsonb_array_elements(data->'months') with ordinality as t(e, ord)))
            || jsonb_build_object('netAmount', 49102.97),
       net_amount = 49102.97
 where id = 'mb-twinkle-marayag-2026' and status = 'hr' and data->>'deliveryDate' = '2027-01-18';

select id, status, net_amount,
       (select e->>'msc' from jsonb_array_elements(data->'months') e where e->>'month' = '2026-04') as april_msc
  from maternity_benefits where id = 'mb-twinkle-marayag-2026';
