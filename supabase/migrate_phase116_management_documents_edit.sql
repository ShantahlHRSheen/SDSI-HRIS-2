-- =============================================================================
-- Phase 116 (SDSI): HR edits Management Documents in the HRIS.
--
--   * md_save   — HR saves the title and figures while the document is with
--                 HR (not yet sent, or returned / taken back).
--   * md_recall — HR takes back a sent document that isn't approved yet, to
--                 edit it. Every signature on it then has to be given again.
--
-- Only HR (hr_admin) can do either. Row Level Security on
-- management_documents is unchanged (phase 115).
-- Needs migrate_phase115_management_documents.sql. Safe to re-run.
-- =============================================================================

create or replace function md_save(p_id text, p_title text, p_data jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  r management_documents%rowtype;
  v_title text := nullif(btrim(coalesce(p_title, '')), '');
begin
  if not coalesce(app_is_hr_manager(), false) then
    raise exception 'Only HR can edit a management document.';
  end if;
  select * into r from management_documents where id = p_id for update;
  if not found then
    raise exception 'Not found.';
  end if;
  if r.status <> 'hr' then
    raise exception 'It was already sent — take it back first to edit it.';
  end if;
  if v_title is null or char_length(v_title) > 200 then
    raise exception 'Give the document a title (up to 200 characters).';
  end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or jsonb_typeof(p_data -> 'rows') <> 'array'
     or octet_length(p_data::text) > 300000 then
    raise exception 'The figures are missing.';
  end if;
  update management_documents set title = v_title, data = p_data where id = p_id;
end;
$$;

revoke all on function md_save(text, text, jsonb) from public, anon;
grant execute on function md_save(text, text, jsonb) to authenticated;

create or replace function md_recall(p_id text)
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
    raise exception 'Only HR can take back a management document.';
  end if;
  select * into r from management_documents where id = p_id for update;
  if not found then
    raise exception 'Not found.';
  end if;
  if r.status not in ('check', 'approve') then
    raise exception 'Only a document waiting to be checked or approved can be taken back.';
  end if;
  update management_documents
     set status = 'hr', returned_note = null, returned_by = null, returned_at = null,
         prepare_at = null, check_at = null, approve_at = null
   where id = p_id;
end;
$$;

revoke all on function md_recall(text) from public, anon;
grant execute on function md_recall(text) to authenticated;
