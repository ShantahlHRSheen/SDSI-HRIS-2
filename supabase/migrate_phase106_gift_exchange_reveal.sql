-- Phase 106: HR reveals a bunutan's pairs (HR only).
--
-- The pairs stay secret until HR clicks "Reveal" (with a confirmation), e.g.
-- after the exchange gift. From then on, HR sees who drew whom; participants
-- still see only their own giftee. A reveal can't be undone.
--
-- Safe to run more than once.

alter table gift_exchanges add column if not exists revealed_at timestamptz;
alter table gift_exchanges add column if not exists revealed_by text references employees (id) on delete set null;

create or replace function gift_exchange_reveal(p_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  me text := app_current_employee_id();
begin
  if me is null or not coalesce(app_is_hr_manager(), false) then
    raise exception 'Only HR can reveal the bunutan.';
  end if;
  update gift_exchanges set revealed_at = now(), revealed_by = me where id = p_id and revealed_at is null;
end;
$$;
revoke all on function gift_exchange_reveal(text) from public, anon;
grant execute on function gift_exchange_reveal(text) to authenticated;

-- HR's list (phase 105), plus the pairs once revealed.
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
      'id', g.id, 'title', g.title, 'note', g.note, 'createdAt', g.created_at, 'revealedAt', g.revealed_at,
      'participants', (select jsonb_agg(jsonb_build_object('name', p.name, 'employeeId', p.employee_id, 'token', p.token, 'drawn', p.drawn_at is not null) order by p.name)
                         from gift_exchange_participants p where p.exchange_id = g.id),
      'pairs', case when g.revealed_at is not null then
                 (select jsonb_agg(jsonb_build_object('santa', p.name, 'giftee', t.name, 'drawn', p.drawn_at is not null) order by p.name)
                    from gift_exchange_participants p
                    left join gift_exchange_participants t on t.id = p.giftee_id
                   where p.exchange_id = g.id)
               end)
      order by g.created_at desc)
    from gift_exchanges g), '[]'::jsonb);
end;
$$;
revoke all on function gift_exchange_admin() from public, anon;
grant execute on function gift_exchange_admin() to authenticated;
