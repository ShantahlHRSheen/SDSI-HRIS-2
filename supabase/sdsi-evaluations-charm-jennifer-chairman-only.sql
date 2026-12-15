-- SDSI: the Dec 14, 2026 regularization evaluations of Jennifer Gonzalez and
-- Charm Jireh Rivera. Lowel B. Magdadaro was set both as a second Department
-- Head (who rates Job Performance) and as Chairman. Per HR he only signs, as
-- Chairman — so he's removed as second Department Head (he hadn't rated or
-- signed), and both evaluations move on to the Chairman. Michelle Ignacio's
-- ratings stay as the Department Head's.
-- Running it again changes nothing.
update sales_admin_evaluations
   set head2_id = null, head2_name = null, head2_data = null, head2_signed_at = null
 where id in ('f05ebbf3-b6d5-441c-9ba2-17985d13ecd8', 'dc837572-6cd8-4c10-9200-e7317dd9d2a1')
   and head2_id = 'emp-001' and head2_signed_at is null;

select app_sae_advance(id) from sales_admin_evaluations
 where id in ('f05ebbf3-b6d5-441c-9ba2-17985d13ecd8', 'dc837572-6cd8-4c10-9200-e7317dd9d2a1');

select employee_name, status, head_name, head2_id, chairman_name from sales_admin_evaluations
 where id in ('f05ebbf3-b6d5-441c-9ba2-17985d13ecd8', 'dc837572-6cd8-4c10-9200-e7317dd9d2a1');
