-- Phase 105: exchange gift draw ("bunutan").
--
-- HR opens a bunutan with a list of participants: HRIS employees, and people
-- outside the HRIS (e.g. an OJT) who draw through a private link. When it
-- opens, everyone is paired at random in one circle (A gives to B, B to C, …,
-- the last to A), so no one draws themselves and no two people draw each
-- other. Each participant then "draws" once and sees only their own giftee.
--
-- The pairs are secret, even to HR: the tables have Row Level Security and
-- no read policies, so nobody can select from them; everything goes through
-- the functions below, which return only the caller's own giftee. Everyone
-- in the bunutan sees which names have already been drawn (not by whom).
-- HR sees who hasn't drawn yet, to remind them.
--
-- Safe to run more than once.

create table if not exists gift_exchanges (
  id text primary key,
  title text not null check (char_length(title) between 1 and 120),
  note text check (note is null or char_length(note) <= 1000),
  created_by text references employees (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists gift_exchange_participants (
  id text primary key,
  exchange_id text not null references gift_exchanges (id) on delete cascade,
  employee_id text references employees (id) on delete set null,
  name text not null check (char_length(name) between 1 and 120),
  token text unique,            -- private link for someone outside the HRIS
  giftee_id text,               -- the secret pair (a participant id)
  drawn_at timestamptz,
  unique (exchange_id, employee_id)
);
create index if not exists gift_exchange_participants_exchange on gift_exchange_participants (exchange_id);

alter table gift_exchanges enable row level security;
alter table gift_exchange_participants enable row level security;
-- No policies: no direct reads or writes. Only the functions below.

-- HR opens a bunutan. p_people: [{ "employeeId": "emp-001" } | { "name": "Sarah (OJT)" }, …]
create or replace function gift_exchange_create(p_id text, p_title text, p_note text, p_people jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  me text := app_current_employee_id();
  x jsonb;
  v_emp text;
  v_name text;
  ids text[];
  n int;
  i int;
begin
  if me is null or not coalesce(app_is_hr_manager(), false) then
    raise exception 'Only HR can open a bunutan.';
  end if;
  if p_id is null or char_length(p_id) not between 1 and 64 then
    raise exception 'Missing id.';
  end if;
  if jsonb_typeof(p_people) is distinct from 'array' or jsonb_array_length(p_people) < 3 or jsonb_array_length(p_people) > 300 then
    raise exception 'Choose at least 3 participants.';
  end if;
  insert into gift_exchanges (id, title, note, created_by)
  values (p_id, left(btrim(p_title), 120), nullif(left(btrim(coalesce(p_note, '')), 1000), ''), me);
  for x in select * from jsonb_array_elements(p_people) loop
    v_emp := nullif(btrim(coalesce(x ->> 'employeeId', '')), '');
    if v_emp is not null then
      if not exists (select 1 from employees where id = v_emp) then
        raise exception 'Unknown employee %.', v_emp;
      end if;
      v_name := app_sae_name(v_emp);
      insert into gift_exchange_participants (id, exchange_id, employee_id, name)
      values (gen_random_uuid()::text, p_id, v_emp, v_name)
      on conflict (exchange_id, employee_id) do nothing;
    else
      v_name := nullif(left(btrim(coalesce(x ->> 'name', '')), 120), '');
      if v_name is null then
        raise exception 'A participant has no name.';
      end if;
      insert into gift_exchange_participants (id, exchange_id, name, token)
      values (gen_random_uuid()::text, p_id, v_name, replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''));
    end if;
  end loop;
  -- The secret pairs: one random circle.
  select array_agg(id order by random()) into ids from gift_exchange_participants where exchange_id = p_id;
  n := coalesce(array_length(ids, 1), 0);
  if n < 3 then
    raise exception 'Choose at least 3 participants.';
  end if;
  for i in 1 .. n loop
    update gift_exchange_participants set giftee_id = ids[(i % n) + 1] where id = ids[i];
  end loop;
end;
$$;
revoke all on function gift_exchange_create(text, text, text, jsonb) from public, anon;
grant execute on function gift_exchange_create(text, text, text, jsonb) to authenticated;

-- What a participant sees: their own result and the names already drawn.
create or replace function app_gift_view(p_participant text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id', g.id,
    'title', g.title,
    'note', g.note,
    'createdAt', g.created_at,
    'me', p.name,
    'drawn', p.drawn_at is not null,
    'giftee', case when p.drawn_at is not null then (select q.name from gift_exchange_participants q where q.id = p.giftee_id) end,
    'total', (select count(*) from gift_exchange_participants a where a.exchange_id = g.id),
    'drawnNames', coalesce((select jsonb_agg(t.name order by t.name)
                              from gift_exchange_participants d
                              join gift_exchange_participants t on t.id = d.giftee_id
                             where d.exchange_id = g.id and d.drawn_at is not null), '[]'::jsonb),
    'names', coalesce((select jsonb_agg(a.name order by a.name) from gift_exchange_participants a where a.exchange_id = g.id), '[]'::jsonb))
  from gift_exchange_participants p
  join gift_exchanges g on g.id = p.exchange_id
  where p.id = p_participant;
$$;
revoke all on function app_gift_view(text) from public, anon, authenticated;

-- The signed-in employee's bunutan (newest first).
create or replace function gift_exchange_mine()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(app_gift_view(p.id) order by g.created_at desc), '[]'::jsonb)
  from gift_exchange_participants p
  join gift_exchanges g on g.id = p.exchange_id
  where p.employee_id is not null and p.employee_id = app_current_employee_id();
$$;
revoke all on function gift_exchange_mine() from public, anon;
grant execute on function gift_exchange_mine() to authenticated;

-- Draw once; returns the participant's view with their giftee.
create or replace function app_gift_draw(p_participant text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  update gift_exchange_participants set drawn_at = now() where id = p_participant and drawn_at is null;
  return app_gift_view(p_participant);
end;
$$;
revoke all on function app_gift_draw(text) from public, anon, authenticated;

create or replace function gift_exchange_draw(p_exchange text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id text;
begin
  select id into v_id from gift_exchange_participants
   where exchange_id = p_exchange and employee_id is not null and employee_id = app_current_employee_id();
  if v_id is null then
    raise exception 'You are not in this bunutan.';
  end if;
  return app_gift_draw(v_id);
end;
$$;
revoke all on function gift_exchange_draw(text) from public, anon;
grant execute on function gift_exchange_draw(text) to authenticated;

-- Someone outside the HRIS, through their private link (no sign-in).
create or replace function gift_exchange_token_view(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select app_gift_view(id) from gift_exchange_participants
   where p_token is not null and char_length(p_token) between 32 and 80 and token = p_token;
$$;
revoke all on function gift_exchange_token_view(text) from public;
grant execute on function gift_exchange_token_view(text) to anon, authenticated;

create or replace function gift_exchange_token_draw(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id text;
begin
  select id into v_id from gift_exchange_participants
   where p_token is not null and char_length(p_token) between 32 and 80 and token = p_token;
  if v_id is null then
    raise exception 'This bunutan link is not valid.';
  end if;
  return app_gift_draw(v_id);
end;
$$;
revoke all on function gift_exchange_token_draw(text) from public;
grant execute on function gift_exchange_token_draw(text) to anon, authenticated;

-- HR: every bunutan, its participants and who hasn't drawn yet — never the pairs.
-- The private links of people outside the HRIS are included so HR can send them.
create or replace function gift_exchange_admin()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not coalesce(app_is_hr_manager(), false) then
    raise exception 'Only HR can manage the bunutan.';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', g.id, 'title', g.title, 'note', g.note, 'createdAt', g.created_at,
      'participants', (select jsonb_agg(jsonb_build_object('name', p.name, 'employeeId', p.employee_id, 'token', p.token, 'drawn', p.drawn_at is not null) order by p.name)
                         from gift_exchange_participants p where p.exchange_id = g.id))
      order by g.created_at desc)
    from gift_exchanges g), '[]'::jsonb);
end;
$$;
revoke all on function gift_exchange_admin() from public, anon;
grant execute on function gift_exchange_admin() to authenticated;

create or replace function gift_exchange_delete(p_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not coalesce(app_is_hr_manager(), false) then
    raise exception 'Only HR can delete a bunutan.';
  end if;
  delete from gift_exchanges where id = p_id;
end;
$$;
revoke all on function gift_exchange_delete(text) from public, anon;
grant execute on function gift_exchange_delete(text) to authenticated;
