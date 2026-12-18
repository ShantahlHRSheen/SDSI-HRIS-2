-- SDSI: Ronald Lugtu (emp-037) leaves the Cabanatuan bunutan 2026.
-- Whoever drew Ronald draws again: their new giftee is the person Ronald
-- would have given to, so the circle stays whole (33 people, no one gets
-- themselves, no two get each other). Nobody is named — not in this script
-- nor in its output — so the pairs stay secret, even to HR.
-- Ronald hadn't drawn yet, so no one else's result changes.
-- Running it again does nothing (Ronald is no longer in it).

do $$
declare
  v_x text := 'bunutan-cbt-2026';
  v_ronald text;
  v_next text;
begin
  select id, giftee_id into v_ronald, v_next
    from gift_exchange_participants where exchange_id = v_x and employee_id = 'emp-037';
  if v_ronald is null then
    return;
  end if;
  -- His Santa now gives to Ronald's giftee, and draws again.
  update gift_exchange_participants set giftee_id = v_next, drawn_at = null
   where exchange_id = v_x and giftee_id = v_ronald;
  delete from gift_exchange_participants where id = v_ronald;
end;
$$;

-- Check (no pairs shown): 33 participants, everyone paired once, one circle,
-- no one gets themselves, no two get each other.
with p as (select id, giftee_id from gift_exchange_participants where exchange_id = 'bunutan-cbt-2026')
select count(*) as participants,
       count(distinct giftee_id) as giftees,
       bool_and(giftee_id <> id) as no_one_gets_themselves,
       bool_and(not exists (select 1 from p q where q.id = p.giftee_id and q.giftee_id = p.id)) as no_mutual_pairs,
       bool_and(giftee_id in (select id from p)) as everyone_in_circle,
       (select count(*) from gift_exchange_participants where exchange_id = 'bunutan-cbt-2026' and drawn_at is not null) as drawn
  from p;
