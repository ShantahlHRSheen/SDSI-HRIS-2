-- SDSI: Junrey M. Japitan's part of three 2026 year-end evaluations, signed
-- with his saved HRIS signature on HR's instruction (Junrey approved his
-- ratings): Jerome M. Cañas, Arnie P. Pangilinan, Loribel Garcia.
-- His ratings and comments stay as he entered them; his recommendation is
-- left blank (HR's decision). His signature is placed at
-- sae/<id>/head.png before this runs; each part is signed only if that file
-- is there. Each evaluation then counts as finished (no Vice Chairperson or
-- Chairman step on these), so it joins the awards.
-- Running it again changes nothing.

update sales_admin_evaluations
   set head_name = app_sae_name('emp-002'), head_signed_at = now()
 where id in ('dbc8f7c6-86de-4fff-a517-603008316940', 'abe0358e-22c8-4c67-8b21-dcd0121502c2', '06019ead-705b-4b3d-a7d9-6d33adb00e9b')
   and head_id = 'emp-002' and status = 'open' and head_signed_at is null
   and app_leave_form_file_exists('sae/' || id || '/head.png');

select app_sae_advance(id)
  from sales_admin_evaluations
 where id in ('dbc8f7c6-86de-4fff-a517-603008316940', 'abe0358e-22c8-4c67-8b21-dcd0121502c2', '06019ead-705b-4b3d-a7d9-6d33adb00e9b');

select employee_name, status, head_name, head_signed_at
  from sales_admin_evaluations
 where id in ('dbc8f7c6-86de-4fff-a517-603008316940', 'abe0358e-22c8-4c67-8b21-dcd0121502c2', '06019ead-705b-4b3d-a7d9-6d33adb00e9b');
