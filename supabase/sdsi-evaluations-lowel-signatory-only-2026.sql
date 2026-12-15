-- SDSI: Charm Jireh Rivera's and Jennifer Gonzalez's re-evaluations for
-- regularization (started by HR on December 14, 2026). Lowel B. Magdadaro
-- signs as Chairman only — he doesn't rate them.
--
-- HR had named him as the second Department Head (who rates Job Performance)
-- as well as the Chairman. He hadn't rated or signed as head yet, so he's
-- taken off as second head; Michelle Ignacio's Job Performance rating is the
-- only one. HR and Michelle have both signed, so each evaluation goes
-- straight to Lowel for his recommendation and signature as Chairman.
-- Running it again changes nothing.

update sales_admin_evaluations
   set head2_id = null, head2_data = null, head2_name = null, head2_signed_at = null
 where id in ('dc837572-6cd8-4c10-9200-e7317dd9d2a1',   -- Charm Jireh Rivera
              'f05ebbf3-b6d5-441c-9ba2-17985d13ecd8')   -- Jennifer Gonzalez
   and head2_id = 'emp-001' and head2_signed_at is null and status = 'open';

select app_sae_advance(id)
  from sales_admin_evaluations
 where id in ('dc837572-6cd8-4c10-9200-e7317dd9d2a1', 'f05ebbf3-b6d5-441c-9ba2-17985d13ecd8');

select employee_name, status, head_name, head_signed_at, head2_id, chairman_name
  from sales_admin_evaluations
 where id in ('dc837572-6cd8-4c10-9200-e7317dd9d2a1', 'f05ebbf3-b6d5-441c-9ba2-17985d13ecd8');
