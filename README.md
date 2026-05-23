# Anjana Weds Srirag — Wedding Planner

Live, cross-device wedding planning dashboard. State (activities + tasks) is
shared across every device through a single JSONBin record, polled every 6
seconds.

Stack: Vite + React 18. No backend to run.

## Local dev

```bash
npm install
cp .env.example .env
# edit .env and fill in VITE_JSONBIN_BIN_ID and VITE_JSONBIN_KEY
npm run dev
```

If env vars are missing, the app boots into a setup screen with the steps to
create a JSONBin.

## JSONBin setup (one-time, ~2 min)

1. Sign up at https://jsonbin.io
2. Create a new bin with body `{}` — copy the **Bin ID** from the URL
3. Account → API Keys → copy your **Master Key**
4. Put both into `.env` locally **and** into Vercel → Project → Settings →
   Environment Variables (Production + Preview + Development)

The first device to load the app seeds the bin with the default schedule and
task list. Every subsequent change on any device propagates to the rest
within ~6 s.

## Deploy to Vercel

1. Import this repo into Vercel
2. Framework preset: **Vite** (auto-detected)
3. Add the two `VITE_*` env vars in Settings → Environment Variables
4. Deploy. Share the URL with the wedding party.

Re-deploy after changing env vars — Vite inlines them at build time, so a
fresh build is required.

## Notes on secrets

`VITE_*` vars are embedded in the client bundle, so the Master Key is visible
to anyone who loads the site. That's acceptable here because the key is
scoped to a single shared bin that everyone needs read/write on anyway —
just don't reuse the same key for any other JSONBin data.
