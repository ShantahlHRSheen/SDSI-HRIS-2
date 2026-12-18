-- =============================================================================
-- Shantahl HRIS — phase 112: Time Clock (Stage 1)
--
-- Employees clock in and out on their phone: a live selfie plus the phone's
-- GPS. The punch is checked against their branch's office pin (a 100 m
-- geofence by default). Online only in this stage; offline saving, face
-- matching and payroll come in later stages.
--
--   * branches: geo_lat / geo_lng (the office pin, set by HR), geo_radius_m
--     (default 100), shift_start / shift_end (office hours).
--   * attendance_punches: one row per clock in / out. The server sets the
--     time, the distance and the status (inside / outside / low accuracy /
--     no office pin) — the phone can't. Employees only add punches through
--     time_clock_punch(), for themselves.
--   * attendance-selfies (private storage): <employee id>/<date>/<file>.jpg.
--
-- Row Level Security: employees see only their own punches and selfies;
-- HR and management (app_is_elevated) see all; only HR reviews.
--
-- Safe to run any time, and safe to re-run.
-- =============================================================================

alter table branches add column if not exists geo_lat double precision;
alter table branches add column if not exists geo_lng double precision;
alter table branches add column if not exists geo_radius_m integer not null default 100;
alter table branches add column if not exists shift_start time;
alter table branches add column if not exists shift_end time;

create table if not exists attendance_punches (
  id uuid primary key default gen_random_uuid(),
  employee_id text not null references employees (id) on delete cascade,
  branch_id text references branches (id) on delete set null,
  kind text not null check (kind in ('in', 'out')),
  punched_at timestamptz not null default now(),
  device_at timestamptz,
  lat double precision,
  lng double precision,
  accuracy_m real,
  distance_m real,
  status text not null check (status in ('inside', 'outside', 'low_accuracy', 'no_pin')),
  selfie_path text,
  review text check (review in ('approved', 'rejected')),
  review_note text,
  reviewed_by text,
  reviewed_at timestamptz
);
create index if not exists attendance_punches_employee_time on attendance_punches (employee_id, punched_at desc);
create index if not exists attendance_punches_time on attendance_punches (punched_at desc);

alter table attendance_punches enable row level security;

drop policy if exists "punches read" on attendance_punches;
create policy "punches read" on attendance_punches for select to authenticated
  using (employee_id = app_current_employee_id() or app_is_elevated());

-- No insert policy: punches come only from time_clock_punch() below.
drop policy if exists "punches review" on attendance_punches;
create policy "punches review" on attendance_punches for update to authenticated
  using (app_has_any_role(array['hr_admin']::app_role[]))
  with check (app_has_any_role(array['hr_admin']::app_role[]));

-- Metres between two points (haversine).
create or replace function app_distance_m(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
returns double precision
language sql
immutable
as $$
  select 2 * 6371000 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2)
    + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  ));
$$;

-- Clock in / out for the signed-in employee. The server decides the time and
-- whether they're inside their branch's geofence:
--   inside        within the radius
--   low_accuracy  outside, but the GPS reading is too rough to tell
--   outside       clearly outside the radius
--   no_pin        HR hasn't set the office pin yet
create or replace function time_clock_punch(
  p_kind text,
  p_lat double precision,
  p_lng double precision,
  p_accuracy real,
  p_selfie_path text,
  p_device_at timestamptz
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
  if me is null then raise exception 'Sign in with your employee account to clock in.'; end if;
  if p_kind not in ('in', 'out') then raise exception 'Clock in or clock out only.'; end if;
  if p_lat is null or p_lng is null then raise exception 'Your location is needed to clock in.'; end if;
  if p_selfie_path is null or split_part(p_selfie_path, '/', 1) <> me then raise exception 'A selfie is needed to clock in.'; end if;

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

  insert into attendance_punches (employee_id, branch_id, kind, device_at, lat, lng, accuracy_m, distance_m, status, selfie_path)
  values (me, b.id, p_kind, p_device_at, p_lat, p_lng, p_accuracy, d, st, p_selfie_path)
  returning * into out_row;
  return out_row;
end;
$$;
revoke all on function time_clock_punch(text, double precision, double precision, real, text, timestamptz) from public, anon;
grant execute on function time_clock_punch(text, double precision, double precision, real, text, timestamptz) to authenticated;

-- Selfies: private; each employee uploads only into their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('attendance-selfies', 'attendance-selfies', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "attendance selfies read" on storage.objects;
create policy "attendance selfies read" on storage.objects for select to authenticated
  using (bucket_id = 'attendance-selfies' and (split_part(name, '/', 1) = app_current_employee_id() or app_is_elevated()));

drop policy if exists "attendance selfies add" on storage.objects;
create policy "attendance selfies add" on storage.objects for insert to authenticated
  with check (bucket_id = 'attendance-selfies' and split_part(name, '/', 1) = app_current_employee_id());
