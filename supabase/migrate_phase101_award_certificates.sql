-- Phase 101: award certificates signed once.
--
-- HR prepares a set of awards (the winners and the awards, frozen as a
-- list); the HR Manager and the Vice Chairperson each review the whole list
-- and sign it once with their saved e-signature; every certificate of the set
-- then prints with both signatures.
--
--   award_certificate_sets: the frozen list (awards jsonb) and who signed.
--   Read: HR and Upper Management. Written only through the functions below.
--   Signatures: leave-forms bucket, awards/<id>/hr.png and awards/<id>/vc.png.
--
-- Safe to run more than once.

create table if not exists award_certificate_sets (
  id text primary key,
  title text not null check (char_length(title) between 1 and 150),
  period text not null check (char_length(period) between 1 and 60),
  awards jsonb not null,
  created_by text references employees (id) on delete set null,
  created_at timestamptz not null default now(),
  hr_id text references employees (id) on delete set null,
  hr_name text,
  hr_signed_at timestamptz,
  vc_id text references employees (id) on delete set null,
  vc_name text,
  vc_signed_at timestamptz
);

alter table award_certificate_sets enable row level security;

drop policy if exists "award sets read" on award_certificate_sets;
create policy "award sets read" on award_certificate_sets for select to authenticated
  using (coalesce(app_is_hr_manager(), false) or app_has_any_role(array['upper_management']::app_role[]));
-- No insert / update / delete policies: written through the functions below.

-- HR prepares the set: the HR Manager (the caller) and the Vice Chairperson
-- (p_vc) sign it.
create or replace function award_set_create(p_id text, p_title text, p_period text, p_awards jsonb, p_vc text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  me text := app_current_employee_id();
begin
  if me is null or not coalesce(app_is_hr_manager(), false) then
    raise exception 'Only HR can prepare award certificates.';
  end if;
  if p_id is null or char_length(p_id) not between 1 and 64 then
    raise exception 'Missing id.';
  end if;
  if jsonb_typeof(p_awards) is distinct from 'array' or jsonb_array_length(p_awards) = 0 or octet_length(p_awards::text) > 200000 then
    raise exception 'Choose the awards to include.';
  end if;
  if p_vc is null or not exists (select 1 from employees where id = p_vc) or p_vc = me then
    raise exception 'Choose the second signatory.';
  end if;
  insert into award_certificate_sets (id, title, period, awards, created_by, hr_id, hr_name, vc_id, vc_name)
  values (p_id, left(btrim(p_title), 150), left(btrim(p_period), 60), p_awards, me, me, app_sae_name(me), p_vc, app_sae_name(p_vc));
end;
$$;

revoke all on function award_set_create(text, text, text, jsonb, text) from public, anon;
grant execute on function award_set_create(text, text, text, jsonb, text) to authenticated;

-- A signatory signs the whole set once (their signature placed first).
create or replace function award_set_sign(p_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  me text := app_current_employee_id();
  r award_certificate_sets%rowtype;
begin
  select * into r from award_certificate_sets where id = p_id for update;
  if not found then
    raise exception 'Award certificates not found.';
  end if;
  if me is not null and me = r.hr_id then
    if r.hr_signed_at is not null then
      raise exception 'You already signed.';
    end if;
    if not app_leave_form_file_exists('awards/' || p_id || '/hr.png') then
      raise exception 'Attach your signature first.';
    end if;
    update award_certificate_sets set hr_signed_at = now(), hr_name = app_sae_name(me) where id = p_id;
  elsif me is not null and me = r.vc_id then
    if r.vc_signed_at is not null then
      raise exception 'You already signed.';
    end if;
    if not app_leave_form_file_exists('awards/' || p_id || '/vc.png') then
      raise exception 'Attach your signature first.';
    end if;
    update award_certificate_sets set vc_signed_at = now(), vc_name = app_sae_name(me) where id = p_id;
  else
    raise exception 'You are not a signatory of these certificates.';
  end if;
end;
$$;

revoke all on function award_set_sign(text) from public, anon;
grant execute on function award_set_sign(text) to authenticated;

-- HR deletes a set (e.g. to prepare a corrected list).
create or replace function award_set_delete(p_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not coalesce(app_is_hr_manager(), false) then
    raise exception 'Only HR can delete award certificates.';
  end if;
  delete from award_certificate_sets where id = p_id;
end;
$$;

revoke all on function award_set_delete(text) from public, anon;
grant execute on function award_set_delete(text) to authenticated;

-- Signatures in storage: read by HR and Upper Management; each signatory
-- places their own, until they've signed.
create or replace function app_can_sign_award(path text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select path ~ '^awards/[^/]+/(hr|vc)\.png$'
    and exists (select 1 from award_certificate_sets s
                 where s.id = split_part(path, '/', 2)
                   and case split_part(path, '/', 3)
                         when 'hr.png' then s.hr_id = app_current_employee_id() and s.hr_signed_at is null
                         when 'vc.png' then s.vc_id = app_current_employee_id() and s.vc_signed_at is null
                         else false
                       end);
$$;

revoke all on function app_can_sign_award(text) from public, anon;
grant execute on function app_can_sign_award(text) to authenticated;

drop policy if exists "award signatures read" on storage.objects;
create policy "award signatures read" on storage.objects for select to authenticated
  using (bucket_id = 'leave-forms' and name like 'awards/%'
         and (coalesce(app_is_hr_manager(), false) or app_has_any_role(array['upper_management']::app_role[])));
drop policy if exists "award sign" on storage.objects;
create policy "award sign" on storage.objects for insert to authenticated
  with check (bucket_id = 'leave-forms' and app_can_sign_award(name));
drop policy if exists "award re-sign" on storage.objects;
create policy "award re-sign" on storage.objects for update to authenticated
  using (bucket_id = 'leave-forms' and app_can_sign_award(name))
  with check (bucket_id = 'leave-forms' and app_can_sign_award(name));
drop policy if exists "award signatures delete hr" on storage.objects;
create policy "award signatures delete hr" on storage.objects for delete to authenticated
  using (bucket_id = 'leave-forms' and name like 'awards/%' and app_is_hr_manager());
