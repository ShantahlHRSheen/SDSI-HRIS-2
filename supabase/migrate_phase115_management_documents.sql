-- =============================================================================
-- Phase 115 (SDSI): Management Documents — computations HR prepares for upper
-- management to review and sign (first one: the Cabanatuan salary increase
-- under the new Region III wage order).
--
--   * HR adds a document (for now with a data file, e.g.
--     sdsi-cabanatuan-wage-increase-2026.sql), then signs it as
--     "Prepared by" and sends it on (md_send).
--   * Then, in order, the two people named on it sign (md_sign):
--       check    — Checked by  (e.g. Maricris Barlinan, CFO)
--       approve  — Approved by (e.g. Sheilah A. Magdadaro, Vice Chairperson)
--     Either can return it to HR with a note (md_return).
--   * Signatures: copies of each one's saved signature in the leave-forms
--     bucket at md/<id>/<prepare|check|approve>.png (like phase 93).
--   * Who can see it (Row Level Security): HR always; once sent, upper
--     management, the CFO and the two signers. Nobody else — the amounts are
--     confidential salary data.
--
-- Needs migrate_phase27_leave_forms.sql and migrate_phase69_regularization.sql.
-- Safe to run any time, and safe to re-run.
-- =============================================================================

create table if not exists management_documents (
  id text primary key,
  kind text not null default 'wage_increase' check (kind in ('wage_increase')),
  title text not null,
  status text not null default 'hr' check (status in ('hr', 'check', 'approve', 'done')),
  data jsonb not null default '{}'::jsonb,
  created_by text references employees (id) on delete set null,
  created_at timestamptz not null default now(),
  prepare_id text references employees (id) on delete set null,
  prepare_name text,
  prepare_at timestamptz,
  check_id text references employees (id) on delete set null,
  check_name text,
  check_at timestamptz,
  approve_id text references employees (id) on delete set null,
  approve_name text,
  approve_at timestamptz,
  returned_note text,
  returned_by text,
  returned_at timestamptz
);

alter table management_documents enable row level security;

-- Upper management (and the CFO) see documents once HR has sent them.
create or replace function app_md_can_read(p_status text, p_check text, p_approve text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(app_is_hr_manager(), false)
      or (p_status <> 'hr'
          and (app_has_any_role(array['upper_management', 'cfo']::app_role[])
               or app_current_employee_id() in (p_check, p_approve)));
$$;

revoke all on function app_md_can_read(text, text, text) from public, anon;
grant execute on function app_md_can_read(text, text, text) to authenticated;

drop policy if exists "md read" on management_documents;
create policy "md read" on management_documents for select to authenticated
  using (app_md_can_read(status, check_id, approve_id));

-- Only HR deletes (not after it's fully signed). All other changes go
-- through the functions below; there's no direct insert or update.
drop policy if exists "md delete hr" on management_documents;
create policy "md delete hr" on management_documents for delete to authenticated
  using (coalesce(app_is_hr_manager(), false) and status <> 'done');

-- HR signs "Prepared by" and sends it to the checker.
create or replace function md_send(p_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  me text := app_current_employee_id();
  r management_documents%rowtype;
begin
  if me is null or not coalesce(app_is_hr_manager(), false) then
    raise exception 'Only HR can send a management document.';
  end if;
  select * into r from management_documents where id = p_id for update;
  if not found then
    raise exception 'Not found.';
  end if;
  if r.status <> 'hr' then
    raise exception 'It was already sent.';
  end if;
  if r.check_id is null or r.approve_id is null then
    raise exception 'Choose who checks and approves it first.';
  end if;
  if not app_leave_form_file_exists('md/' || p_id || '/prepare.png') then
    raise exception 'Attach your signature first.';
  end if;
  update management_documents
     set status = 'check', prepare_id = me, prepare_name = app_reg_name(me), prepare_at = now(),
         check_at = null, approve_at = null
   where id = p_id;
end;
$$;

revoke all on function md_send(text) from public, anon;
grant execute on function md_send(text) to authenticated;

-- The checker, then the approver, signs.
create or replace function md_sign(p_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  me text := app_current_employee_id();
  r management_documents%rowtype;
  who text;
begin
  select * into r from management_documents where id = p_id for update;
  if not found then
    raise exception 'Not found.';
  end if;
  who := case r.status when 'check' then r.check_id when 'approve' then r.approve_id end;
  if me is null or who is null or who is distinct from me then
    raise exception 'This document isn''t waiting for your signature.';
  end if;
  if not app_leave_form_file_exists('md/' || p_id || '/' || r.status || '.png') then
    raise exception 'Attach your signature first.';
  end if;
  update management_documents
     set status = case r.status when 'check' then 'approve' else 'done' end,
         check_at = case when r.status = 'check' then now() else check_at end,
         approve_at = case when r.status = 'approve' then now() else approve_at end
   where id = p_id;
end;
$$;

revoke all on function md_sign(text) from public, anon;
grant execute on function md_sign(text) to authenticated;

-- The checker or approver sends it back to HR with a note.
create or replace function md_return(p_id text, p_note text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  me text := app_current_employee_id();
  r management_documents%rowtype;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  who text;
begin
  select * into r from management_documents where id = p_id for update;
  if not found then
    raise exception 'Not found.';
  end if;
  who := case r.status when 'check' then r.check_id when 'approve' then r.approve_id end;
  if me is null or who is null or who is distinct from me then
    raise exception 'This document isn''t waiting for you.';
  end if;
  if v_note is null or char_length(v_note) > 1000 then
    raise exception 'Say what needs changing (up to 1000 characters).';
  end if;
  update management_documents
     set status = 'hr', returned_note = v_note, returned_by = app_reg_name(me), returned_at = now(),
         prepare_at = null, check_at = null, approve_at = null
   where id = p_id;
end;
$$;

revoke all on function md_return(text, text) from public, anon;
grant execute on function md_return(text, text) to authenticated;

-- ---- Signatures (leave-forms bucket, md/<id>/<step>.png) ---------------------

-- Only the person whose turn it is puts their signature for that step.
create or replace function app_can_sign_md(path text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select path ~ '^md/[^/]+/(prepare|check|approve)\.png$'
    and exists (
      select 1 from management_documents r
       where r.id = split_part(path, '/', 2)
         and case split_part(path, '/', 3)
               when 'prepare.png' then r.status = 'hr' and coalesce(app_is_hr_manager(), false)
               when 'check.png' then r.status = 'check' and r.check_id = app_current_employee_id()
               when 'approve.png' then r.status = 'approve' and r.approve_id = app_current_employee_id()
               else false
             end);
$$;

revoke all on function app_can_sign_md(text) from public, anon;
grant execute on function app_can_sign_md(text) to authenticated;

create or replace function app_can_read_md(path text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select path like 'md/%'
    and exists (select 1 from management_documents r
                 where r.id = split_part(path, '/', 2)
                   and app_md_can_read(r.status, r.check_id, r.approve_id));
$$;

revoke all on function app_can_read_md(text) from public, anon;
grant execute on function app_can_read_md(text) to authenticated;

drop policy if exists "md signatures read" on storage.objects;
create policy "md signatures read" on storage.objects for select to authenticated
  using (bucket_id = 'leave-forms' and app_can_read_md(name));
drop policy if exists "md sign" on storage.objects;
create policy "md sign" on storage.objects for insert to authenticated
  with check (bucket_id = 'leave-forms' and app_can_sign_md(name));
drop policy if exists "md re-sign" on storage.objects;
create policy "md re-sign" on storage.objects for update to authenticated
  using (bucket_id = 'leave-forms' and app_can_sign_md(name))
  with check (bucket_id = 'leave-forms' and app_can_sign_md(name));
drop policy if exists "md files delete hr" on storage.objects;
create policy "md files delete hr" on storage.objects for delete to authenticated
  using (bucket_id = 'leave-forms' and name like 'md/%' and app_is_hr_manager());
