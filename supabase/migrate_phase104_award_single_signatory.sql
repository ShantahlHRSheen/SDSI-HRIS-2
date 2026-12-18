-- Phase 104: award certificate sets signed by the HR Manager alone.
--
-- A set may have no second signatory (vc_id and vc_name both empty): it is
-- complete once the HR Manager signs, and its certificates print with one
-- signature. HR chooses this when preparing a set ("HR Manager only").
-- The public verification (phase 103) treats such a set as valid once HR has
-- signed, and now also gives the second signatory's own title (e.g.
-- Business Unit President) instead of always "Vice Chairperson".
--
-- Safe to run more than once.

-- p_vc null or '' = the HR Manager signs alone.
create or replace function award_set_create(p_id text, p_title text, p_period text, p_awards jsonb, p_vc text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  me text := app_current_employee_id();
  v_vc text := nullif(btrim(coalesce(p_vc, '')), '');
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
  if v_vc is not null and (not exists (select 1 from employees where id = v_vc) or v_vc = me) then
    raise exception 'Choose the second signatory.';
  end if;
  insert into award_certificate_sets (id, title, period, awards, created_by, hr_id, hr_name, vc_id, vc_name)
  values (p_id, left(btrim(p_title), 150), left(btrim(p_period), 60), p_awards, me, me, app_sae_name(me), v_vc,
          case when v_vc is not null then app_sae_name(v_vc) end);
end;
$$;

revoke all on function award_set_create(text, text, text, jsonb, text) from public, anon;
grant execute on function award_set_create(text, text, text, jsonb, text) to authenticated;

create or replace function award_certificate_verify(p_set text, p_n int)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  r award_certificate_sets%rowtype;
  a jsonb;
  solo boolean;
  v_title text;
begin
  if p_set is null or char_length(p_set) > 64 or p_n is null or p_n < 1 then
    return null;
  end if;
  select * into r from award_certificate_sets where id = p_set;
  if not found or p_n > jsonb_array_length(r.awards) then
    return null;
  end if;
  a := r.awards -> (p_n - 1);
  solo := r.vc_id is null and r.vc_name is null;
  if not solo then
    select p.title
      into v_title
      from employees e left join positions p on p.id = e.position_id
     where e.id = r.vc_id;
  end if;
  return jsonb_build_object(
    'name', a ->> 'name',
    'award', a ->> 'award',
    'period', r.period,
    'title', r.title,
    'hrName', r.hr_name,
    'hrSignedAt', r.hr_signed_at,
    'vcName', r.vc_name,
    'vcTitle', case when solo then null else coalesce(nullif(v_title, ''), 'Vice Chairperson') end,
    'vcSignedAt', r.vc_signed_at,
    'solo', solo,
    'valid', r.hr_signed_at is not null and (solo or r.vc_signed_at is not null));
end;
$$;

revoke all on function award_certificate_verify(text, int) from public;
grant execute on function award_certificate_verify(text, int) to anon, authenticated;
