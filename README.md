# Spa Panel: browser demo

**[Open the live demo](https://kenjirl.github.io/spa-panel-demo/)**. An admin panel for a small spa, with Indonesian screens and invented data.

This is the `demo` branch. **To use the panel for a real spa, take the [`main` branch](https://github.com/Kenjirl/spa-panel-demo/tree/main)**: it has a real login, a database and step-by-step instructions.

## How the demo works

- There is no server and no database. The starting data and the demo login are in [`src/lib/spa/sample-data.ts`](src/lib/spa/sample-data.ts).
- What you change is saved in your own browser (`localStorage`). Nobody else sees it, and **Reset demo** brings the original data back.
- The login only shows how signing in looks. It protects nothing, so never put real customer data here.
- WhatsApp is never opened, because the sample phone numbers could belong to real people.

## Try it

1. Open the demo and look at the free times and the price list, as a visitor would.
2. Choose **Masuk untuk pengelola** at the bottom. The email and password are already filled in.
3. Add a booking or mark a visit as **Hadir**, then look at **Tindak Lanjut**, **Keuangan** and the public **Jadwal** again.
4. Install it like an app from the sign-in page: **Add to Home Screen** in Safari on an iPhone, **Install app** in Chrome.

## Run it on your computer

You need [Node.js 24](https://nodejs.org) or newer.

```bash
git clone --branch demo https://github.com/Kenjirl/spa-panel-demo.git
cd spa-panel-demo
npm install
npm run dev
```

Open http://localhost:3000/spa-panel-demo/.

## For maintainers

Pushing to this branch publishes the demo through `.github/workflows/pages.yml`. To bring over a change from `main`, merge it into `demo`. The differences are mostly in `src/lib/spa/data.ts`, `src/lib/spa/actions.ts`, the login, and the public pages. `supabase/` and `backup/` belong to `main` and are not used here.

## License

MIT, see [`LICENSE`](LICENSE). Based on the Studio Admin template by Mohammed Arham Khan.
