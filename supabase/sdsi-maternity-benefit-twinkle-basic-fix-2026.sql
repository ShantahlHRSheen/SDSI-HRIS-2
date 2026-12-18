-- SDSI: Twinkle Ann Marayag's Maternity Benefit voucher (still an HR draft):
-- monthly basic 15,389.15 (590 x 313 / 12), not 16,562.90.
--   Full pay 15,389.15 x 3.5 = 53,862.03; SSS benefit 52,500.00 -> salary differential 1,362.03
--   Contributions for 3.5 months on 15,389.15: SSS 2,712.50 (MSC 15,500), PhilHealth 1,346.56, Pag-IBIG 700.00 = 4,759.06
--   Net 53,862.03 - 4,759.06 = 49,102.97
-- Only the basic, the deductions and the net change; the rest stays as it is.
update maternity_benefits
   set data = data
            || jsonb_build_object(
                 'monthlySalary', 15389.15,
                 'deductions', '[{"label":"SSS Contribution for 3.5 months","amount":2712.5},{"label":"PhilHealth Contribution for 3.5 months","amount":1346.56},{"label":"HDMF Contribution for 3.5 months","amount":700}]'::jsonb,
                 'netAmount', 49102.97),
       net_amount = 49102.97
 where id = 'mb-twinkle-marayag-2026' and status = 'hr';

select id, status, net_amount, data->>'monthlySalary' as monthly_basic from maternity_benefits where id = 'mb-twinkle-marayag-2026';
