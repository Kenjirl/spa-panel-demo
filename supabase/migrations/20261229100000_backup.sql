-- One read-only door for the daily Google Drive backup. It returns every record, so it needs a long random secret.
-- Only the secret's hash is stored, by hand and never in Git. Without a row here, nobody gets in.

create table private.backup_access (
  id boolean primary key default true check (id),
  key_hash bytea not null check (length(key_hash) = 32)
);
revoke all on private.backup_access from public, anon, authenticated;

create function public.backup(secret text) returns jsonb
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
    'visits', (select coalesce(jsonb_agg(to_jsonb(t) order by created_at, id), '[]') from public.visits t)
  );
end
$$;
revoke all on function public.backup(text) from public, authenticated;
grant execute on function public.backup(text) to anon;
