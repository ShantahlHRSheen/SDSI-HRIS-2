-- SDSI: the 16-certificate "2026 awards" batch (prepared Dec 3, 2026) is
-- signed by the HR Manager only — Sheilah A. Magdadaro removed as second
-- signatory (she hadn't signed it). Needs migrate_phase104.
update award_certificate_sets
   set vc_id = null, vc_name = null, vc_signed_at = null
 where id = '2d756328-0a14-4895-9f19-9a5916993d59' and vc_signed_at is null;

select title, jsonb_array_length(awards) as certificates, hr_name, hr_signed_at, vc_name from award_certificate_sets where id = '2d756328-0a14-4895-9f19-9a5916993d59';
