-- SDSI: Cabanatuan exchange gift draw (bunutan) 2026 — 35 participants.
-- 32 HRIS employees draw in the HRIS (Exchange Gift); 3 outside the HRIS
-- (Maricris Imperial, Angela Leonardo, Sarah — OJT, Cosmetics) draw through a
-- private link HR copies from the Exchange Gift page.
-- Pairs: one random circle, made here and never shown (not even in this
-- script's output). Needs migrate_phase105_gift_exchange.sql.
-- Note shown to everyone: gift budget ₱200, exchange on December 23, 2026.
-- Running it again adds nothing (fixed id); it only updates the note.

do $$
declare
  v_id text := 'bunutan-cbt-2026';
  emp text;
  ids text[];
  n int;
  i int;
begin
  if exists (select 1 from gift_exchanges where id = v_id) then
    update gift_exchanges set note = 'Gift budget: ₱200 · Exchange gift on December 23, 2026' where id = v_id;
    return;
  end if;
  insert into gift_exchanges (id, title, note, created_by)
  values (v_id, 'Cabanatuan Exchange Gift 2026', 'Gift budget: ₱200 · Exchange gift on December 23, 2026', 'emp-012');
  foreach emp in array array[
    'emp-005', 'emp-011', 'emp-009', 'emp-006', 'emp-010', 'emp-012', 'emp-045', 'emp-042',
    'emp-048', 'emp-043', 'emp-049', 'emp-044', 'emp-050', 'emp-046', 'emp-002', 'emp-035',
    'emp-036', 'emp-034', 'emp-015', 'emp-013', 'emp-037', 'emp-018', 'emp-017', 'emp-038',
    'emp-024', 'emp-023', '04de235f-e05f-426a-842a-3f6109d5ae8a', '48387188-d601-43e9-8192-d15d3fc4292d',
    'emp-014', 'emp-029', 'emp-030', '7b0fc725-f1ad-4cfe-88aa-39d5b19b8ce5'] loop
    insert into gift_exchange_participants (id, exchange_id, employee_id, name)
    values (gen_random_uuid()::text, v_id, emp, app_sae_name(emp));
  end loop;
  insert into gift_exchange_participants (id, exchange_id, name, token)
  select gen_random_uuid()::text, v_id, x, replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
    from unnest(array['Maricris Imperial', 'Angela Leonardo', 'Sarah (OJT - Cosmetics)']) as x;
  select array_agg(id order by random()) into ids from gift_exchange_participants where exchange_id = v_id;
  n := array_length(ids, 1);
  for i in 1 .. n loop
    update gift_exchange_participants set giftee_id = ids[(i % n) + 1] where id = ids[i];
  end loop;
end;
$$;

-- Check (no pairs shown): 35 participants, 35 paired, none drawn yet.
select count(*) as participants, count(giftee_id) as paired, count(drawn_at) as drawn,
       bool_and(giftee_id <> id) as no_one_gets_themselves
  from gift_exchange_participants where exchange_id = 'bunutan-cbt-2026';
