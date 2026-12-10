-- SDSI: Erwin Carreon's two pending leave forms (Dec 26, 1 day; Dec 28, half
-- day), filed Nov 26 before Jaz Eusebio became his supervisor, still name
-- Sheena as department head — so Jaz can't see them and Sheena can't sign.
-- Move them to Jaz (only while the head's part is unsigned).
update leave_forms
   set department_head_id = 'emp-024', department_head = 'Jaz Eusebio'
 where leave_request_id in ('b45c9362-ea42-49ec-bb26-885e269f7a14', 'af540f1a-c88d-41ad-a8a4-3d1d61dbca71')
   and head_signed_at is null;

select leave_request_id, department_head, head_signed_at from leave_forms
 where leave_request_id in ('b45c9362-ea42-49ec-bb26-885e269f7a14', 'af540f1a-c88d-41ad-a8a4-3d1d61dbca71');
