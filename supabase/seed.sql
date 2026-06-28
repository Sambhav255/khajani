-- Dev seed data (run manually after schema)
-- Creates 1 group, 2 users, 3 places
-- Note: in production, users come from auth.users via the trigger

insert into public.groups (id, name) values
  ('00000000-0000-0000-0000-000000000001', 'Us');

-- Seed places (group_id matches above)
insert into public.places (id, group_id, added_by, name, address, area, lat, lng, status, cuisine) values
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002',
   'Le Sherpa', 'Thamel, Kathmandu', 'Thamel', 27.7172, 85.3096, 'want_to_try', 'Continental'),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002',
   'Trisara', 'Lazimpat, Kathmandu', 'Lazimpat', 27.7237, 85.3175, 'planned', 'Indian'),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002',
   'Bhojan Griha', 'Dillibazaar, Kathmandu', 'Dillibazaar', 27.7089, 85.3327, 'visited', 'Nepali');
