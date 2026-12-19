-- =============================================================================
-- Shantahl HRIS — phase 114: Photobooth photos (Stage 2), kept for 2 days (48 hours)
--
--   * photobooth (private storage): the finished photobooth photos, named
--     <employee id>__<time>.jpg. No table: the gallery lists the folder.
--   * Every signed-in employee sees all of them (HR's choice). No one outside
--     the HRIS can open them.
--   * Each employee uploads only under their own id.
--   * Deleting: HR can delete any photo at any time, and employees their own;
--     anyone signed in can delete photos older than 2 days (48 hours) — the
--     Photobooth page does this each time it opens, so photos last 2 days.
--
-- Safe to run any time, and safe to re-run.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photobooth', 'photobooth', false, 3145728, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "photobooth read" on storage.objects;
create policy "photobooth read" on storage.objects for select to authenticated
  using (bucket_id = 'photobooth' and app_current_employee_id() is not null);

drop policy if exists "photobooth add" on storage.objects;
create policy "photobooth add" on storage.objects for insert to authenticated
  with check (bucket_id = 'photobooth' and split_part(name, '__', 1) = app_current_employee_id() and name not like '%/%');

drop policy if exists "photobooth delete" on storage.objects;
create policy "photobooth delete" on storage.objects for delete to authenticated
  using (
    bucket_id = 'photobooth'
    and app_current_employee_id() is not null
    and (
      split_part(name, '__', 1) = app_current_employee_id()
      or app_has_any_role(array['hr_admin']::app_role[])
      or created_at < now() - interval '48 hours'
    )
  );
