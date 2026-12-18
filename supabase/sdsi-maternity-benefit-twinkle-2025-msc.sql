-- SDSI: Twinkle Ann Marayag's Maternity Benefit voucher (HR draft): her SSS
-- monthly salary credits for July - December 2025, from her daily rates then
-- (per HR): 540 Jul-Oct -> 540 x 313 / 12 = 14,085 -> MSC 14,000;
--           560 Nov-Dec -> 560 x 313 / 12 = 14,606.67 -> MSC 14,500.
-- The 6 highest MSC stay 3 x 15,500 + 3 x 14,500 = 90,000 -> SSS 52,500.00,
-- so the net stays 49,102.97. Only the 12 months on the voucher change.
update maternity_benefits
   set data = jsonb_set(data, '{months}', '[
     {"month":"2025-07","msc":14000},{"month":"2025-08","msc":14000},{"month":"2025-09","msc":14000},
     {"month":"2025-10","msc":14000},{"month":"2025-11","msc":14500},{"month":"2025-12","msc":14500},
     {"month":"2026-01","msc":14500},{"month":"2026-02","msc":14500},{"month":"2026-03","msc":14500},
     {"month":"2026-04","msc":15500},{"month":"2026-05","msc":15500},{"month":"2026-06","msc":15500}]'::jsonb)
 where id = 'mb-twinkle-marayag-2026' and status = 'hr' and data->>'deliveryDate' = '2026-12-18';

select id, status, net_amount, jsonb_array_length(data->'months') as months from maternity_benefits where id = 'mb-twinkle-marayag-2026';
