-- Simple bookkeeping: how a visit was paid, what the therapist earns from it, and what the spa spends.

alter table public.therapists
  add column commission_percent integer not null default 0 check (commission_percent between 0 and 100);

alter table public.visits
  add column payment_method text check (payment_method in ('tunai', 'qris', 'transfer')),
  -- A copy of the therapist's percentage on the day, so changing it later leaves past months alone.
  add column commission_percent integer check (commission_percent between 0 and 100);
update public.visits set commission_percent = 0 where status = 'hadir';

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  spent_on date not null,
  category text not null check (category in ('bahan', 'sewa', 'utilitas', 'gaji', 'peralatan', 'lainnya')),
  amount integer not null check (amount > 0),
  notes text not null default '' check (length(notes) <= 2000),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Staff cannot write visits.commission_percent, only this trigger does.
create function private.set_commission() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.status <> 'hadir' then
    new.payment_method := null;
    new.commission_percent := null;
  elsif new.commission_percent is null or (tg_op = 'UPDATE' and new.therapist_id <> old.therapist_id) then
    select t.commission_percent into new.commission_percent from public.therapists t where t.id = new.therapist_id;
  end if;
  return new;
end
$$;
revoke all on function private.set_commission() from public;
create trigger set_commission before insert or update on public.visits
  for each row execute function private.set_commission();

alter table public.expenses enable row level security;
create policy "staff only" on public.expenses to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
grant select on public.expenses to authenticated;
grant insert (spent_on, category, amount, notes), update (spent_on, category, amount, notes, deleted_at)
  on public.expenses to authenticated;
grant insert (commission_percent), update (commission_percent) on public.therapists to authenticated;
grant insert (payment_method), update (payment_method) on public.visits to authenticated;

create or replace function public.backup(secret text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (
    select 1 from private.backup_access where key_hash = sha256(convert_to(backup.secret, 'UTF8'))
  ) then
    raise exception 'refused' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'settings', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.settings t),
    'customers', (select coalesce(jsonb_agg(to_jsonb(t) order by created_at, id), '[]') from public.customers t),
    'treatments', (select coalesce(jsonb_agg(to_jsonb(t) order by created_at, id), '[]') from public.treatments t),
    'therapists', (select coalesce(jsonb_agg(to_jsonb(t) order by created_at, id), '[]') from public.therapists t),
    'rooms', (select coalesce(jsonb_agg(to_jsonb(t) order by created_at, id), '[]') from public.rooms t),
    'visits', (select coalesce(jsonb_agg(to_jsonb(t) order by created_at, id), '[]') from public.visits t),
    'expenses', (select coalesce(jsonb_agg(to_jsonb(t) order by created_at, id), '[]') from public.expenses t)
  );
end
$$;
