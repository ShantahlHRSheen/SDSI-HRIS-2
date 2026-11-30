-- Phase 102: special awards that HR adds by hand (any award, any employee),
-- with a short description and the certificate's wording. They print like
-- the other award certificates and go into the list signed once (phase 101).
--
--   special_awards: read by HR and Upper Management; only the HR Manager
--   adds, edits or deletes.
--
-- Safe to run more than once.

create table if not exists special_awards (
  id text primary key,
  employee_id text not null references employees (id) on delete cascade,
  employee_name text not null check (char_length(employee_name) between 1 and 150),
  award text not null check (char_length(award) between 1 and 120),
  description text not null default '' check (char_length(description) <= 300),
  wording text not null default '' check (char_length(wording) <= 1500),
  period text not null check (char_length(period) between 1 and 60),
  created_by text references employees (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists special_awards_period_idx on special_awards (period, created_at);

alter table special_awards enable row level security;

drop policy if exists "special awards read" on special_awards;
create policy "special awards read" on special_awards for select to authenticated
  using (coalesce(app_is_hr_manager(), false) or app_has_any_role(array['upper_management']::app_role[]));
drop policy if exists "special awards write" on special_awards;
create policy "special awards write" on special_awards for all to authenticated
  using (app_is_hr_manager()) with check (app_is_hr_manager());
