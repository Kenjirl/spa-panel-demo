-- Sample data for a local Supabase only. Never run this on the real project:
-- it creates logins with a known password. "supabase db push" does not run it, "supabase db reset" (local) does.

-- owner@contoh.test is staff. outsider@contoh.test can sign in but is not staff, to test the access rules.
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data,
  raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
select '00000000-0000-0000-0000-000000000000', id::uuid, 'authenticated', 'authenticated', email,
  extensions.crypt('contoh-lokal-saja', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
from (values
  ('00000000-0000-0000-0000-00000000000a', 'owner@contoh.test'),
  ('00000000-0000-0000-0000-00000000000b', 'outsider@contoh.test')
) as accounts (id, email);
insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), id, id::text, 'email', jsonb_build_object('sub', id::text, 'email', email), now(), now(), now()
from auth.users;
insert into public.staff (user_id) values ('00000000-0000-0000-0000-00000000000a');
insert into private.backup_access (key_hash) values (sha256('cadangan-lokal-saja'));

-- "Owner" comes from the migration.
insert into public.therapists (name, commission_percent) values ('Sari', 40), ('Dewi', 30);
insert into public.rooms (name) values ('Ruang 1'), ('Ruang 2'), ('Ruang 3');

insert into public.treatments (name, price, duration_minutes, revisit_days) values
  ('Facial', 250000, 60, 30),
  ('Swedish massage', 300000, 60, 14),
  ('Hot stone massage', 400000, 90, 21),
  ('Body scrub', 275000, 60, 30),
  ('Foot reflexology', 150000, 30, 14),
  ('Hair spa', 200000, 60, 21),
  ('Acne treatment', 350000, 60, 14),
  ('Full spa package', 750000, 120, 45);

insert into public.customers (name, phone, birthday, notes) values
  ('Ani Wijaya', '0812-0000-0001', '1985-03-12', 'Kulit sensitif'),
  ('Rina Kusuma', '0812-0000-0002', '1990-07-02', ''),
  ('Maya Lestari', '0812-0000-0003', '1978-11-25', 'Alergi minyak lavender'),
  ('Lina Hartono', '0812-0000-0004', '1995-01-18', ''),
  ('Budi Santoso', '0812-0000-0005', '1982-05-09', 'Nyeri punggung bawah'),
  ('Citra Dewanti', '0812-0000-0006', '1998-09-30', ''),
  ('Tika Rahma', '0812-0000-0007', '1988-12-31', 'Lebih suka terapis Sari'),
  ('Yuni Pratiwi', '0812-0000-0008', '1975-04-04', 'Tekanan darah tinggi'),
  ('Nadia Putri', '0812-0000-0009', '2000-08-21', ''),
  ('Hendra Gunawan', '0812-0000-0010', '1980-02-14', ''),
  ('Sinta Maharani', '0812-0000-0011', '1993-06-06', 'Alergi kacang'),
  ('Wulan Sari', '0812-0000-0012', '1987-10-10', '');

-- Days count from today, so the sample never looks old.
insert into public.visits (customer_id, treatment_id, therapist_id, room_id, starts_at, ends_at, status, price,
  next_visit_date, notes)
select c.id, t.id, p.id, r.id, today + day + start, today + day + finish, status, v.price, today + next_day, v.notes
from (values
  (-62, time '10:00', time '11:00', 'Ani Wijaya', 'Facial', 'Dewi', 'Ruang 2', 'hadir', 250000, -32, ''),
  (-59, '10:00', '11:00', 'Lina Hartono', 'Facial', 'Owner', 'Ruang 3', 'hadir', 250000, -29, ''),
  (-50, '10:00', '12:00', 'Sinta Maharani', 'Full spa package', 'Sari', 'Ruang 1', 'hadir', 750000, -5, ''),
  (-48, '13:00', '14:30', 'Maya Lestari', 'Hot stone massage', 'Owner', 'Ruang 3', 'hadir', 400000, -27, ''),
  (-45, '10:00', '11:00', 'Tika Rahma', 'Hair spa', 'Sari', 'Ruang 1', 'hadir', 200000, -24, ''),
  (-44, '13:00', '14:00', 'Rina Kusuma', 'Swedish massage', 'Dewi', 'Ruang 2', 'hadir', 300000, -30, ''),
  (-40, '15:00', '15:30', 'Yuni Pratiwi', 'Foot reflexology', 'Owner', 'Ruang 3', 'hadir', 150000, -26, ''),
  (-38, '11:00', '12:00', 'Budi Santoso', 'Swedish massage', 'Sari', 'Ruang 1', 'hadir', 300000, -24, ''),
  (-36, '11:00', '12:00', 'Nadia Putri', 'Body scrub', 'Owner', 'Ruang 3', 'hadir', 275000, -6, ''),
  (-33, '09:00', '10:00', 'Citra Dewanti', 'Acne treatment', 'Owner', 'Ruang 3', 'hadir', 350000, -19, ''),
  (-31, '09:00', '10:00', 'Ani Wijaya', 'Facial', 'Owner', 'Ruang 3', 'hadir', 250000, -1, ''),
  (-30, '10:00', '11:00', 'Rina Kusuma', 'Swedish massage', 'Sari', 'Ruang 1', 'hadir', 300000, -16, ''),
  (-28, '14:00', '15:00', 'Lina Hartono', 'Facial', 'Dewi', 'Ruang 2', 'hadir', 250000, 2, ''),
  (-27, '16:00', '16:30', 'Yuni Pratiwi', 'Foot reflexology', 'Dewi', 'Ruang 2', 'hadir', 150000, -13, ''),
  (-26, '11:00', '12:30', 'Maya Lestari', 'Hot stone massage', 'Sari', 'Ruang 1', 'hadir', 400000, -5, ''),
  (-24, '16:00', '17:00', 'Budi Santoso', 'Swedish massage', 'Sari', 'Ruang 1', 'hadir', 300000, -10, ''),
  (-23, '11:00', '12:00', 'Tika Rahma', 'Hair spa', 'Dewi', 'Ruang 2', 'hadir', 200000, -2, ''),
  (-21, '13:00', '14:00', 'Hendra Gunawan', 'Swedish massage', 'Owner', 'Ruang 3', 'hadir', 300000, -7, ''),
  (-19, '16:00', '17:00', 'Citra Dewanti', 'Acne treatment', 'Dewi', 'Ruang 2', 'hadir', 350000, -5, ''),
  (-13, '09:00', '10:00', 'Rina Kusuma', 'Swedish massage', 'Sari', 'Ruang 1', 'hadir', 300000, 1, ''),
  (-13, '14:00', '15:00', 'Nadia Putri', 'Facial', 'Dewi', 'Ruang 2', 'tidak_datang', 250000, null, 'Tidak menjawab telepon'),
  (-12, '09:00', '09:30', 'Yuni Pratiwi', 'Foot reflexology', 'Owner', 'Ruang 3', 'hadir', 150000, 2, ''),
  (-10, '11:00', '12:00', 'Budi Santoso', 'Swedish massage', 'Sari', 'Ruang 1', 'hadir', 300000, 4, ''),
  (-10, '11:00', '12:00', 'Sinta Maharani', 'Body scrub', 'Owner', 'Ruang 3', 'batal', 275000, null, 'Sakit, akan menghubungi lagi'),
  (-9, '10:00', '11:00', 'Wulan Sari', 'Facial', 'Dewi', 'Ruang 2', 'hadir', 250000, 21, ''),
  (-5, '15:00', '16:00', 'Lina Hartono', 'Hair spa', 'Sari', 'Ruang 1', 'hadir', 180000, 16, 'Diskon pelanggan setia'),
  (-5, '16:00', '17:00', 'Citra Dewanti', 'Acne treatment', 'Dewi', 'Ruang 2', 'hadir', 350000, 9, ''),
  (0, '09:00', '10:00', 'Wulan Sari', 'Hair spa', 'Sari', 'Ruang 1', 'hadir', 200000, 21, ''),
  (0, '10:00', '11:00', 'Ani Wijaya', 'Facial', 'Sari', 'Ruang 1', 'booking', 250000, null, ''),
  (0, '11:00', '12:00', 'Tika Rahma', 'Swedish massage', 'Dewi', 'Ruang 2', 'booking', 300000, null, ''),
  (0, '13:00', '14:00', 'Maya Lestari', 'Body scrub', 'Sari', 'Ruang 1', 'booking', 275000, null, ''),
  (0, '13:00', '14:00', 'Lina Hartono', 'Facial', 'Dewi', 'Ruang 2', 'booking', 250000, null, ''),
  (0, '14:30', '16:00', 'Budi Santoso', 'Hot stone massage', 'Owner', 'Ruang 3', 'booking', 400000, null, ''),
  (0, '16:00', '16:30', 'Citra Dewanti', 'Foot reflexology', 'Dewi', 'Ruang 2', 'booking', 150000, null, ''),
  (1, '10:00', '11:00', 'Citra Dewanti', 'Acne treatment', 'Dewi', 'Ruang 2', 'booking', 350000, null, ''),
  (1, '14:00', '14:30', 'Lina Hartono', 'Foot reflexology', 'Sari', 'Ruang 1', 'booking', 150000, null, ''),
  (2, '09:30', '10:30', 'Tika Rahma', 'Hair spa', 'Sari', 'Ruang 1', 'booking', 200000, null, ''),
  (2, '13:00', '15:00', 'Sinta Maharani', 'Full spa package', 'Owner', 'Ruang 3', 'booking', 750000, null, ''),
  (3, '11:00', '12:00', 'Budi Santoso', 'Swedish massage', 'Dewi', 'Ruang 2', 'booking', 300000, null, ''),
  (5, '10:00', '11:00', 'Lina Hartono', 'Facial', 'Sari', 'Ruang 1', 'booking', 250000, null, ''),
  (5, '10:00', '11:00', 'Budi Santoso', 'Swedish massage', 'Owner', 'Ruang 3', 'booking', 325000, null, ''),
  (6, '13:00', '14:30', 'Maya Lestari', 'Hot stone massage', 'Dewi', 'Ruang 2', 'booking', 400000, null, ''),
  (8, '11:00', '12:00', 'Ani Wijaya', 'Swedish massage', 'Sari', 'Ruang 1', 'booking', 325000, null, ''),
  (11, '14:00', '15:00', 'Citra Dewanti', 'Acne treatment', 'Dewi', 'Ruang 2', 'booking', 350000, null, '')
) as v (day, start, finish, customer, treatment, therapist, room, status, price, next_day, notes)
cross join (select (now() at time zone 'Asia/Jakarta')::date as today) as clock
join public.customers c on c.name = v.customer
join public.treatments t on t.name = v.treatment
join public.therapists p on p.name = v.therapist
join public.rooms r on r.name = v.room;

update public.visits v set payment_method = (array['tunai', 'qris', 'transfer'])[1 + n % 3]
from (select id, row_number() over (order by starts_at, id) as n from public.visits where status = 'hadir') as paid
where paid.id = v.id and n <= 23;

insert into public.expenses (spent_on, category, amount, notes)
select (now() at time zone 'Asia/Jakarta')::date + day, category, amount, notes
from (values
  (-56, 'sewa', 1500000, 'Sewa bulan lalu'),
  (-46, 'bahan', 320000, 'Minyak pijat dan masker'),
  (-27, 'sewa', 1500000, 'Sewa bulan ini'),
  (-20, 'bahan', 275000, 'Minyak pijat'),
  (-8, 'utilitas', 410000, 'Listrik dan air'),
  (-1, 'peralatan', 180000, 'Handuk')
) as e (day, category, amount, notes);
