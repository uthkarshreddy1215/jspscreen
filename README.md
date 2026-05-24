# JanaSena Admin Screening Portal

Admin-only candidate assessment tool (Next.js Pages Router + Supabase).

## Setup

```bash
cd janasena-screening
npm install
```

Copy env vars (already in `.env.local` for local dev):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_ADMIN_CODE` (default `JSP@ADMIN2024`)
- `SUPABASE_SERVICE_ROLE_KEY` (required for Add/Delete candidate)

## Run locally

```bash
npm run dev
```

Open http://localhost:3000

1. **Register** with admin code `JSP@ADMIN2024`, or **Login** if you already have an admin account.
2. Use **Candidates** → **+ Add Candidate** to create screening records.
3. Data auto-saves to Supabase (`profiles` + `assessments`).

## Deploy to Vercel

1. Push this folder to GitHub.
2. Import in Vercel → set the same environment variables.
3. Deploy.

## Database

Uses existing Supabase tables: `profiles`, `assessments`, `quiz_config`.

Optional: run `admin_meta` / `notes` migration from the parent `janasena-assessment` repo (`005_admin_screening.sql`) if submitter notes fail to save.

## Features

- Dashboard analytics
- Candidate list + assess (Profile, Scorecard, Red Flags, Report)
- Compare rankings
- Edit Questions (saved to `quiz_config`)
- Submit report summary
