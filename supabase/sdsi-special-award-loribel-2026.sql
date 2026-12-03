-- SDSI: Loribel Garcia's 2026 special award, signed by the HR Manager and
-- Junrey M. Japitan (Business Unit President) instead of the Vice Chairperson.
--   * Most Dedicated & Hardworking Employee Award (suggested by Junrey in her
--     year-end evaluation).
--   * Its own certificate set (81da52a5-7407-4215-b055-a88b096c9143): Sheena signs her part in the HRIS
--     (Award certificates > Review & sign). Junrey's saved HRIS signature is
--     placed on HR's instruction (Junrey approved it) at awards/81da52a5-7407-4215-b055-a88b096c9143/vc.png
--     before this runs; his part is marked signed only if that file is there.
-- Needs phases 101-103. Running it again adds nothing (fixed ids).

insert into special_awards (id, employee_id, employee_name, award, description, wording, period, created_by)
values ('sa-2026-mdh-emp-035', 'emp-035', 'Loribel Garcia', 'Most Dedicated & Hardworking Employee Award', 'Suggested by Junrey M. Japitan',
        'Your unwavering focus, hard work and commitment to delivering quality work every time have set an example of dedication for everyone in the Company',
        '2026', 'emp-012')
on conflict (id) do nothing;

insert into award_certificate_sets (id, title, period, awards, created_by, hr_id, hr_name, vc_id, vc_name)
select '81da52a5-7407-4215-b055-a88b096c9143', '2026 award - Loribel Garcia', '2026',
       jsonb_build_array(jsonb_build_object('award', a.award, 'employeeId', a.employee_id, 'name', a.employee_name, 'description', a.description, 'wording', a.wording)),
       'emp-012', 'emp-012', app_sae_name('emp-012'), 'emp-002', app_sae_name('emp-002')
from special_awards a where a.id = 'sa-2026-mdh-emp-035'
on conflict (id) do nothing;

update award_certificate_sets set vc_signed_at = now()
where id = '81da52a5-7407-4215-b055-a88b096c9143' and vc_signed_at is null
  and app_leave_form_file_exists('awards/81da52a5-7407-4215-b055-a88b096c9143/vc.png');

select title, hr_name, hr_signed_at, vc_name, vc_signed_at from award_certificate_sets where id = '81da52a5-7407-4215-b055-a88b096c9143';
