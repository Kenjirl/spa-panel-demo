-- Spa Panel: tables and access rules.
-- Visitors (anon) can read no table at all, only the two public_* functions at the bottom.
-- Signing in is not enough either: the account must also be listed in public.staff.

create schema private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  phone text not null default '' check (length(phone) <= 30),
  birthday date,
  notes text not null default '' check (length(notes) <= 2000),
  created_at timestamptz not null default now()
);

create table public.treatments (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  price integer not null check (price >= 0),
  duration_minutes integer not null check (duration_minutes between 5 and 720),
  revisit_days integer check (revisit_days between 1 and 3650),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.therapists (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.rooms (like public.therapists including all);

-- Times are wall-clock times in the spa's own zone (settings.time_zone), so they carry no zone here.
create table public.visits (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id),
  treatment_id uuid not null references public.treatments (id),
  therapist_id uuid not null references public.therapists (id),
  room_id uuid references public.rooms (id),
  starts_at timestamp not null,
  ends_at timestamp not null,
  status text not null default 'booking' check (status in ('booking', 'hadir', 'tidak_datang', 'batal')),
  price integer not null check (price >= 0),
  next_visit_date date,
  notes text not null default '' check (length(notes) <= 2000),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at and ends_at <= starts_at + interval '12 hours')
);
create index on public.visits (starts_at);
create index on public.visits (customer_id);

create table public.settings (
  id boolean primary key default true check (id),
  spa_name text not null check (length(trim(spa_name)) between 1 and 120),
  opening_time time not null,
  closing_time time not null,
  time_zone text not null check (time_zone in ('Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura')),
  whatsapp_message text not null check (length(whatsapp_message) between 1 and 1000),
  check (closing_time > opening_time)
);

insert into public.settings (spa_name, opening_time, closing_time, time_zone, whatsapp_message) values (
  'Spa Panel', '09:00', '18:00', 'Asia/Jakarta',
  'Halo {nama}, sudah waktunya untuk {perawatan} berikutnya di {spa}. Mau kami bantu jadwalkan?'
);
insert into public.therapists (name) values ('Owner');

create function private.is_staff() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.staff where user_id = (select auth.uid())) $$;
revoke all on function private.is_staff() from public;
grant execute on function private.is_staff() to authenticated;

-- Supabase hands out broad rights on new tables. Take them all back, then give only what the panel uses.
-- Nobody gets DELETE, and staff can only be added from the Supabase dashboard.
revoke all on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

alter table public.staff enable row level security;
alter table public.customers enable row level security;
alter table public.treatments enable row level security;
alter table public.therapists enable row level security;
alter table public.rooms enable row level security;
alter table public.visits enable row level security;
alter table public.settings enable row level security;

grant select on public.staff, public.customers, public.treatments, public.therapists, public.rooms, public.visits,
  public.settings to authenticated;
grant insert (name, phone, birthday, notes), update (name, phone, birthday, notes)
  on public.customers to authenticated;
grant insert (name, price, duration_minutes, revisit_days, active),
  update (name, price, duration_minutes, revisit_days, active) on public.treatments to authenticated;
grant insert (name, active), update (name, active) on public.therapists, public.rooms to authenticated;
grant insert (customer_id, treatment_id, therapist_id, room_id, starts_at, ends_at, status, price, next_visit_date, notes),
  update (customer_id, treatment_id, therapist_id, room_id, starts_at, ends_at, status, price, next_visit_date, notes)
  on public.visits to authenticated;
grant update (spa_name, opening_time, closing_time, time_zone, whatsapp_message) on public.settings to authenticated;

create policy "see own staff row" on public.staff for select to authenticated using (user_id = (select auth.uid()));
create policy "staff only" on public.customers to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "staff only" on public.treatments to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "staff only" on public.therapists to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "staff only" on public.rooms to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "staff only" on public.visits to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "staff only" on public.settings to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));

-- What visitors may see. These run with full rights, so return nothing personal from them.

create function public.public_treatments()
returns table (name text, price integer, duration_minutes integer)
language sql stable security definer set search_path = ''
as $$
  select t.name, t.price, t.duration_minutes from public.treatments t where t.active order by t.created_at, t.name
$$;

-- One day in half hours. "penuh" means every active therapist is busy. Only today and the next 30 days.
create function public.public_schedule(day date default null) returns jsonb
language sql stable security definer set search_path = ''
as $$
  with clock as (
    select s.opening_time, s.closing_time, now() at time zone s.time_zone as local_now from public.settings s
  ), chosen as (
    select *, local_now::date as today,
      case when day between local_now::date and local_now::date + 30 then day else local_now::date end as shown
    from clock
  )
  select jsonb_build_object(
    'today', c.today,
    'day', c.shown,
    'slots', coalesce((
      select jsonb_agg(jsonb_build_object(
        'time', to_char(slot, 'HH24:MI'),
        'state', case
          when slot < c.local_now then 'lewat'
          when exists (
            select 1 from public.therapists t where t.active and not exists (
              select 1 from public.visits v
              where v.therapist_id = t.id and v.status in ('booking', 'hadir')
                and v.starts_at < slot + interval '30 minutes' and v.ends_at > slot
            )
          ) then 'tersedia'
          else 'penuh' end
      ) order by slot)
      from generate_series(
        c.shown + c.opening_time, c.shown + c.closing_time - interval '30 minutes', interval '30 minutes'
      ) as slot
    ), '[]'::jsonb)
  )
  from chosen c
$$;

revoke all on function public.public_treatments(), public.public_schedule(date) from public;
grant execute on function public.public_treatments(), public.public_schedule(date) to anon, authenticated;
