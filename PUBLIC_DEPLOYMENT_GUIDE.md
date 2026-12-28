# WasteWatch Public Deployment Guide

Right now, WasteWatch uses a cloud database (Supabase PostgreSQL + PostGIS), while the API server, admin dashboard, and image uploads still default to your local machine. To let multiple citizens, collectors, and administrators use WasteWatch reliably from anywhere, deploy all three parts to free public hosting.

## 1. Deploy the Backend API (Render Free Tier)

1. Sign in to [Render](https://render.com) with GitHub.
2. Click **New** -> **Blueprint** and select the `ForeProGeek/WasteWatch` repository. Render reads `render.yaml` automatically.
3. Set the required environment variables:
   - `DATABASE_URL`: Your Supabase PostgreSQL pooler connection string (same one in `backend/.env`, keeping `sslmode=require&pgbouncer=true&connection_limit=5&pool_timeout=30`).
   - `CORS_ORIGIN`: Your deployed admin dashboard URL (e.g. `https://wastewatch-admin.vercel.app`).
   - `PUBLIC_API_URL`: Your Render service URL (e.g. `https://wastewatch-api.onrender.com`).
   - `FIREBASE_STORAGE_BUCKET` and `FIREBASE_SERVICE_ACCOUNT_PATH` (optional initially, recommended for permanent photo storage — Render's free disk resets on restart/redeploy).
4. Wait for deploy to complete and verify:
   `https://<your-render-url>/api/health` returns `{"status":"ok", ...}`.

> Note: Render's free tier spins down after ~15 minutes of inactivity. The first request after sleep takes ~30–50 seconds.

## 2. Deploy the Admin Dashboard (Vercel Free Tier)

1. Sign in to [Vercel](https://vercel.com) with GitHub.
2. Click **Add New Project** -> select `ForeProGeek/WasteWatch`.
3. Set **Root Directory** to `admin-dashboard`.
4. Add Environment Variable:
   - `VITE_API_URL` = `https://<your-render-url>/api`
5. Deploy. (`admin-dashboard/vercel.json` is already configured so refreshing `/reports`, `/heatmap`, `/collectors`, or `/analytics` does not return 404.)
6. Copy your Vercel URL and update `CORS_ORIGIN` on Render to match it exactly.

## 3. Build the Public Android APK (EAS Cloud)

Set your live HTTPS API URL in `mobile/eas.json` under the `production` profile (or as an EAS environment variable):

```json
"production": {
  "env": {
    "EXPO_PUBLIC_API_URL": "https://<your-render-url>/api"
  },
  "android": {
    "buildType": "apk"
  }
}
```

Then run from `mobile/`:

```powershell
$env:EAS_NO_VCS="1"
eas build -p android --profile production
```

Share the resulting `.apk` link with citizens and collectors. Anyone on any mobile network or Wi-Fi will connect directly to the live backend and shared Supabase database.

## 4. Operational Roles for Real Multi-User Use

- **Citizens:** Download the APK and create their own account directly inside the app (`Register`). Public sign-up always assigns the `CITIZEN` role.
- **Collectors:** Cannot self-register publicly. An administrator logs into the Admin Dashboard -> **Collectors** -> **Provision Collector** to create each collector's account (and can suspend/reactivate accounts immediately if someone leaves).
- **Administrators:** Use the deployed Admin Dashboard URL to verify incidents, reject spam, dispatch collectors, inspect after-cleanup proof photos, and mark reports `RESOLVED`.

## 5. Checklist Before Opening to the Public

- [ ] Backend deployed over **HTTPS** (`https://...`) with `NODE_ENV=production`
- [ ] `JWT_SECRET` set to a strong random secret on Render (never reuse a dev value)
- [ ] `CORS_ORIGIN` set strictly to the Admin Dashboard HTTPS origin (no `*`)
- [ ] Cloud object storage (Firebase Storage) configured so uploaded photos persist across restarts
- [ ] Change default seeded demo account passwords (`admin@wastewatch.ng`, `collector1@wastewatch.ng`, etc.) before real users join
- [ ] Remove `./plugins/withCleartextTraffic` from `mobile/app.json` once the APK exclusively targets your HTTPS backend
