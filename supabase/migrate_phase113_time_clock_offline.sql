-- =============================================================================
-- Shantahl HRIS — phase 113: Time Clock (Stage 2) — clocking in offline
--
-- With no signal, the phone keeps the clock-in (selfie, GPS, time) and sends
-- it when it's back online. Needs phase 112.
--
--   * attendance_punches.offline / synced_at: saved on the phone, sent later.
--   * client_id: the phone's own id for the punch, so a retry never adds it twice.
--   * clock_drift_s: how far the phone's clock was from the server's when it
--     sent the punch (a phone whose time was changed shows up here).
--   * time_clock_now(): the server time, so the phone can keep its offline
--     clock-ins on server time.
--   * time_clock_punch_offline(): records a saved clock-in at the time it was
--     made (not in the future, not older than 7 days). Same geofence check.
--
-- Row Level Security as in phase 112 (own punches; HR / management all).
-- Safe to run any time, and safe to re-run.
-- =============================================================================

alter table attendance_punches add column if not exists offline boolean not null default false;
alter table attendance_punches add column if not exists synced_at timestamptz;
alter table attendance_punches add column if not exists client_id uuid;
alter table attendance_punches add column if not exists clock_drift_s integer;
create unique index if not exists attendance_punches_client_id on attendance_punches (client_id) where client_id is not null;

create or replace function time_clock_now()
returns timestamptz
language sql
stable
as $$ select now(); $$;
revoke all on function time_clock_now() from public, anon;
grant execute on function time_clock_now() to authenticated;

create or replace function time_clock_punch_offline(
  p_client_id uuid,
  p_kind text,
  p_lat double precision,
  p_lng double precision,
  p_accuracy real,
  p_selfie_path text,
  p_punched_at timestamptz,
  p_device_at timestamptz,
  p_device_now timestamptz
)
returns attendance_punches
language plpgsql
security definer
set search_path = public
as $$
declare
  me text := app_current_employee_id();
  b branches;
  d double precision;
  st text;
  out_row attendance_punches;
begin
  if me is null then raise exception 'Sign in with your employee account to send your clock-ins.'; end if;
  if p_client_id is null then raise exception 'Missing clock-in id.'; end if;

  -- Already sent (a retry): return it as it is.
  select * into out_row from attendance_punches where client_id = p_client_id;
  if out_row.id is not null then
    if out_row.employee_id <> me then raise exception 'This clock-in belongs to someone else.'; end if;
    return out_row;
  end if;

  if p_kind not in ('in', 'out') then raise exception 'Clock in or clock out only.'; end if;
  if p_lat is null or p_lng is null then raise exception 'Your location is needed to clock in.'; end if;
  if p_selfie_path is null or split_part(p_selfie_path, '/', 1) <> me then raise exception 'A selfie is needed to clock in.'; end if;
  if p_punched_at is null or p_punched_at > now() + interval '2 minutes' then raise exception 'The clock-in time is in the future — check the phone''s date and time.'; end if;
  if p_punched_at < now() - interval '7 days' then raise exception 'This clock-in is more than 7 days old — ask HR to enter it.'; end if;

  select br.* into b from branches br join employees e on e.branch_id = br.id where e.id = me;
  if b.id is null or b.geo_lat is null or b.geo_lng is null then
    st := 'no_pin';
  else
    d := app_distance_m(p_lat, p_lng, b.geo_lat, b.geo_lng);
    if d <= b.geo_radius_m then st := 'inside';
    elsif d - coalesce(p_accuracy, 0) <= b.geo_radius_m then st := 'low_accuracy';
    else st := 'outside';
    end if;
  end if;

  insert into attendance_punches (employee_id, branch_id, kind, punched_at, device_at, lat, lng, accuracy_m, distance_m, status, selfie_path,
                                  offline, synced_at, client_id, clock_drift_s)
  values (me, b.id, p_kind, p_punched_at, p_device_at, p_lat, p_lng, p_accuracy, d, st, p_selfie_path,
          true, now(), p_client_id, case when p_device_now is null then null else round(extract(epoch from (p_device_now - now())))::int end)
  returning * into out_row;
  return out_row;
end;
$$;
revoke all on function time_clock_punch_offline(uuid, text, double precision, double precision, real, text, timestamptz, timestamptz, timestamptz) from public, anon;
grant execute on function time_clock_punch_offline(uuid, text, double precision, double precision, real, text, timestamptz, timestamptz, timestamptz) to authenticated;
