# Spa Panel

An admin panel for a small spa: customers, visits, treatments, follow-up and the daily schedule. The screens are in Indonesian.

**[Try the live demo](https://kenjirl.github.io/spa-panel-demo/)**. Nothing to install, and the login is filled in for you. Everything you change stays in your own browser.

| Branch | Use it to | Data |
|---|---|---|
| `main` (this one) | Run the panel for a real spa | Your own Supabase database |
| [`demo`](https://github.com/Kenjirl/spa-panel-demo/tree/demo) | Look around | Invented, kept in the visitor's browser |

## What it does

- **For staff, after signing in:** today's appointments, a day and week schedule, visits, customers with their history, treatments, a follow-up list that says who to contact first, and settings.
- **Bookkeeping:** payment method per visit, expenses, a commission percentage per therapist, the profit of each month, and the hours and earnings of each therapist. Every staff account can see it. It is not a tax or accounting system.
- **For everyone:** free times, the price list, and an optional booking panel that opens WhatsApp with a ready message.
- **Access:** every table is protected by row level security. Visitors can read no table, only a few public functions.
- **Backups:** an optional daily Excel file in your own Google Drive.

Built with Next.js, React, TypeScript, Tailwind CSS, shadcn/ui and Supabase.

## Try it on your computer

You need [Node.js 24](https://nodejs.org) or newer, and [Docker](https://www.docker.com) running. This uses a test database on your computer, filled with invented data.

1. Get the code:

   ```bash
   git clone https://github.com/Kenjirl/spa-panel-demo.git spa-panel
   cd spa-panel
   npm install
   ```

2. Start the test database. The first time takes a few minutes:

   ```bash
   npm run db:start
   ```

3. Make the settings file:

   ```bash
   cp .env.example .env.local
   ```

   Show the addresses and keys with `npx supabase status -o env`. Copy `API_URL` to `SUPABASE_URL`, and `PUBLISHABLE_KEY` to `SUPABASE_PUBLISHABLE_KEY`.

4. Start the website:

   ```bash
   npm run dev
   ```

5. Open http://localhost:3000/masuk. The sample email and password are in `supabase/seed.sql`. They only work on your computer.

Stop the database with `npm run db:stop`.

## Use it for a real spa

You need accounts at [Supabase](https://supabase.com) for the data and [Vercel](https://vercel.com) for the website. Both have a free plan: check that its limits and terms fit your business.

### 1. Create the database

1. In Supabase, create a new project. Choose a region near you, and keep the database password somewhere safe.
2. Connect this folder to it. The project ref is the part before `.supabase.co` in the project's address:

   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   ```

3. Look at what will be added, then add it:

   ```bash
   npx supabase db push --remote --dry-run
   npx supabase db push --remote
   ```

   Never add `--include-seed` here. It would create a login whose password is public.

### 2. Create your login

1. In the Supabase dashboard, open **Authentication** and turn off new sign-ups, so only you can add accounts. Set a minimum password length of 12.
2. Under **Authentication > Users**, add a user with your email and a strong password.
3. An account can only open the panel when it is on the staff list. In the **SQL Editor**, run this with your own email:

   ```sql
   insert into public.staff (user_id)
   select id from auth.users where email = 'you@example.com';
   ```

Repeat steps 2 and 3 for each member of staff.

### 3. Connect the website

1. In the Supabase dashboard, find the project's URL and its **publishable** key under **Project Settings**. Never use the secret key.
2. Put both in `.env.local`, run `npm run dev`, and check that you can sign in at http://localhost:3000/masuk.

### 4. Put it online

1. Copy this repository to your own GitHub account. In Vercel, add a new project and import that copy.
2. Under **Environment Variables**, add `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` for Production, then deploy.
3. Recommended: in the project's **Firewall**, add a rate limit for `POST` requests whose path does not start with `/dashboard`, for example 10 per 5 minutes per IP address. It slows down password guessing.

`vercel.json` visits the public pages three times a day, so a free database is not paused for being idle. It also runs the site in Singapore: change `regions` if your database is elsewhere.

### 5. Fill in your spa

Sign in and open **Pengaturan** for the spa's name, opening hours, time zone and WhatsApp messages. Add your treatments under **Perawatan**, therapists under **Terapis** and rooms under **Ruangan**.

To use your own name and look, change:

- `src/config/app-config.ts`: the name shown on every page
- `src/components/brand.tsx` and `src/app/icon.svg`: the logo and the icon
- `public/panel.webmanifest`, `public/app-icon.png`, `public/app-icon-maskable.png` and `src/app/apple-icon.png`: the name and icons of the installed app
- `src/app/globals.css`: the colours

### 6. Install it like an app

Open the sign-in page on your phone or computer:

- **iPhone or iPad (Safari):** Share, then **Add to Home Screen**.
- **Android (Chrome):** the menu, then **Install app** or **Add to Home screen**.
- **Computer (Chrome):** the install icon in the address bar.

It opens in its own window and still needs internet.

### 7. Set up backups before adding real customers

Follow [`backup/README.md`](backup/README.md). It saves an Excel file to your Google Drive every day, and explains how to restore one.

## Tests

```bash
npm test
npm run test:access
```

The first checks the business rules. The second checks who can read and change what, and needs the test database running with `.env.local` pointing to it.

## License

MIT, see [`LICENSE`](LICENSE). Based on the Studio Admin template by Mohammed Arham Khan.
