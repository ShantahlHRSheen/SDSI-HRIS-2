-- SDSI: office hours per branch, for the Time Clock (phase 112), and the
-- 100 m geofence. The office pins are set by HR on the Time Clock page
-- (standing at the office: "Use my location"), so they're not set here.
update branches b
   set shift_start = v.s::time, shift_end = v.e::time, geo_radius_m = 100
  from (values
    ('br-cbt', '08:00', '17:00'),  -- Cabanatuan: 109 Apo St., Mabini Homesite
    ('br-mnl', '10:00', '19:00'),  -- Manila: Paraclete Bldg, 1543 Quezon Ave., West Triangle, QC
    ('br-lcn', '09:00', '18:00'),  -- Lucena: 2F, M.L. Tagarao St., Brgy. 5
    ('br-mdu', '09:00', '18:00'),  -- Mandaue: City Times Square 2, Tipolo (across Parkmall)
    ('br-dvo', '10:00', '20:00'),  -- Davao: C6 GF, Grand Complex, Carnation St., Buhangin
    ('br-bcd', '09:00', '18:00'),  -- Bacolod: 3F, Hi-Strip 4 Bldg, Villa Angela, Villamonte
    ('br-cdo', '08:00', '17:00'),  -- Cagayan de Oro: 2F, Carino Bldg, Kauswagan
    ('br-pgs', '09:00', '18:00'),  -- Pangasinan: 2F, Torres Bldg, 44 Teroso St., Poblacion West, Calasiao
    ('br-cav', '09:00', '18:00')   -- Cavite: 2F, FTC Bldg, 50 Pala-pala Rd., Sampaloc 1, Dasmarinas
  ) as v(id, s, e)
 where b.id = v.id;

select id, name, shift_start, shift_end, geo_radius_m, geo_lat, geo_lng from branches order by name;
