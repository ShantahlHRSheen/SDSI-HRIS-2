-- SDSI: Arnie P. Pangilinan's 2026 special award, signed by the HR Manager
-- and Junrey M. Japitan (Business Unit President).
--   * Outstanding Multitasker Award (suggested by Junrey in his year-end
--     evaluation).
--   * Its own certificate set (528adf2d-2678-445c-a385-d35556626e4a): Sheena signs her part in the HRIS
--     (Award certificates > Review & sign). Junrey's saved HRIS signature is
--     placed on HR's instruction at awards/528adf2d-2678-445c-a385-d35556626e4a/vc.png before this runs; his
--     part is marked signed only if that file is there.
-- Needs phases 101-103. Running it again adds nothing (fixed ids).

insert into special_awards (id, employee_id, employee_name, award, description, wording, period, created_by)
values ('sa-2026-omt-emp-036', 'emp-036', 'Arnie P. Pangilinan', 'Outstanding Multitasker Award', 'Suggested by Junrey M. Japitan',
        'Your willingness to take on any task that helps the Company grow, handling many responsibilities at once and always without complaint, has made you a dependable pillar of your team',
        '2026', 'emp-012')
on conflict (id) do nothing;

insert into award_certificate_sets (id, title, period, awards, created_by, hr_id, hr_name, vc_id, vc_name)
select '528adf2d-2678-445c-a385-d35556626e4a', '2026 award - Arnie Pangilinan', '2026',
       jsonb_build_array(jsonb_build_object('award', a.award, 'employeeId', a.employee_id, 'name', a.employee_name, 'description', a.description, 'wording', a.wording)),
       'emp-012', 'emp-012', app_sae_name('emp-012'), 'emp-002', app_sae_name('emp-002')
from special_awards a where a.id = 'sa-2026-omt-emp-036'
on conflict (id) do nothing;

update award_certificate_sets set vc_signed_at = now()
where id = '528adf2d-2678-445c-a385-d35556626e4a' and vc_signed_at is null
  and app_leave_form_file_exists('awards/528adf2d-2678-445c-a385-d35556626e4a/vc.png');

select title, hr_name, hr_signed_at, vc_name, vc_signed_at from award_certificate_sets where id = '528adf2d-2678-445c-a385-d35556626e4a';
