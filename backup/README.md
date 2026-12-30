# Daily backup to Google Drive

`google-drive.gs` runs in the owner's Google account once a day. It reads the database through `public.backup()`, saves one Excel file in the Drive folder "Cadangan Panel Spa", and moves copies older than 30 days to the bin. If it fails, it emails the owner and keeps the old copies.

## Set up, once

First make the secret key, in the project folder, in a macOS or Linux terminal. The database must be linked, and `.env.local` must hold its address and publishable key:

```bash
set -a; . ./.env.local; set +a
SECRET=$(openssl rand -hex 32)
HASH=$(printf %s "$SECRET" | openssl dgst -sha256 -r | cut -d' ' -f1)
npx supabase db query --remote "insert into private.backup_access (key_hash) values (decode('$HASH', 'hex')) on conflict (id) do update set key_hash = excluded.key_hash"
(umask 077; printf '{"url":"%s","key":"%s","secret":"%s"}' "$SUPABASE_URL" "$SUPABASE_PUBLISHABLE_KEY" "$SECRET" > backup/kunci.local.txt)
```

This writes `backup/kunci.local.txt`, which Git ignores. Then:

1. Open https://script.google.com with the Google account that should hold the backups, and choose **New project**.
2. Delete the example code, paste everything from `google-drive.gs`, and save.
3. Open **Project Settings** (the gear), then **Script Properties**, **Add script property**. Property: `KUNCI`. Value: the whole line from `kunci.local.txt`. Save.
4. Back in the **Editor**, choose `mulai` next to **Run**, and press **Run**.
5. Google asks for permission. It warns that the app is not verified, because it is your own script: choose **Advanced**, then go to the project, and allow everything it lists.
6. Check that the folder in Google Drive holds today's Excel file.
7. Delete `kunci.local.txt`. Anyone who has it can read all customer data.

After an update of the panel, paste the new `google-drive.gs` over the old one. An older script does not know the new kinds of records, such as expenses, and leaves them out without a warning.

Running `mulai` again is safe: it makes a new copy and keeps one daily schedule.

## Restore

Only into a new, empty project whose migrations have been applied. The SQL refuses to run when there are customers or visits.

    node backup/restore.ts "Cadangan 2026-12-29 02.10.xlsx" > backup/pulihkan.sql

Then run `backup/pulihkan.sql` with `supabase db query --file`. Logins are not in the backup: create the owner's account again and add it to `staff`. Test against the local database first, and delete the SQL file afterwards: it holds customer data.

The local database takes the file another way, because the command above runs one statement at a time there:

    docker exec -i supabase_db_spa-panel-demo psql -U postgres -v ON_ERROR_STOP=1 < backup/pulihkan.sql

## Replace or remove the secret

The database only stores its SHA-256 hash, in `private.backup_access`. Update that row and the `KUNCI` property together. Deleting the row closes the door at once.
