-- Phase 103: QR verification of award certificates.
--
-- Each certificate in a set (phase 101) prints a QR code linking to
-- /verify/<set id>/<number>. Anyone who scans it — without signing in — sees
-- only what the certificate itself shows: the awardee, the award, the period,
-- the signatories and whether it is fully signed. Nothing else is exposed:
-- no scores, no other awards, no list of sets.
--
-- Safe to run more than once.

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
begin
  if p_set is null or char_length(p_set) > 64 or p_n is null or p_n < 1 then
    return null;
  end if;
  select * into r from award_certificate_sets where id = p_set;
  if not found or p_n > jsonb_array_length(r.awards) then
    return null;
  end if;
  a := r.awards -> (p_n - 1);
  return jsonb_build_object(
    'name', a ->> 'name',
    'award', a ->> 'award',
    'period', r.period,
    'title', r.title,
    'hrName', r.hr_name,
    'hrSignedAt', r.hr_signed_at,
    'vcName', r.vc_name,
    'vcSignedAt', r.vc_signed_at,
    'valid', r.hr_signed_at is not null and r.vc_signed_at is not null);
end;
$$;

revoke all on function award_certificate_verify(text, int) from public;
grant execute on function award_certificate_verify(text, int) to anon, authenticated;
