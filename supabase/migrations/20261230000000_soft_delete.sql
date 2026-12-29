-- Deleting only hides a customer or treatment, so old visits keep pointing at a real record. Nobody gets DELETE.

alter table public.customers add column deleted_at timestamptz;
alter table public.treatments add column deleted_at timestamptz;
grant update (deleted_at) on public.customers, public.treatments to authenticated;

create or replace function public.public_treatments()
returns table (name text, price integer, duration_minutes integer)
language sql stable security definer set search_path = ''
as $$
  select t.name, t.price, t.duration_minutes from public.treatments t
  where t.active and t.deleted_at is null order by t.created_at, t.name
$$;
