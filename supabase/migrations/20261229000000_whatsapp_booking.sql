-- Visitors can ask for a booking through WhatsApp. Nothing they do is saved here.

alter table public.settings
  add column booking_enabled boolean not null default false,
  add column booking_phone text not null default '' check (length(booking_phone) <= 30),
  add column booking_message text not null
    default 'Halo {spa}, saya ingin booking {perawatan} pada {tanggal} jam {jam}. Apakah masih tersedia?'
    check (length(booking_message) between 1 and 1000),
  add check (not booking_enabled or length(regexp_replace(booking_phone, '\D', '', 'g')) >= 9);

grant update (booking_enabled, booking_phone, booking_message) on public.settings to authenticated;

-- Null while the feature is off, so the number is only handed out when the owner wants it to be.
create function public.public_booking() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'spa_name', s.spa_name, 'time_zone', s.time_zone,
    'opening_time', to_char(s.opening_time, 'HH24:MI'), 'closing_time', to_char(s.closing_time, 'HH24:MI'),
    'phone', s.booking_phone, 'message', s.booking_message
  )
  from public.settings s where s.booking_enabled
$$;
revoke all on function public.public_booking() from public;
grant execute on function public.public_booking() to anon, authenticated;
