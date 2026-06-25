# NSMQ Team Selection Platform

[![GitHub](https://img.shields.io/badge/repo-nsmq--platform-blue)](https://github.com/NasamuAlhassan/nsmq-platform)

Private web app for running NSMQ-format practice contests and making data-driven team selection decisions.

Built for coaches and students preparing for the National Science & Maths Quiz (NSMQ).

## Features

- **Admin accounts** — coaches sign up with email + password (no email verification)
- **Student logins** — admins create username/password accounts for each student
- **Question bank** — manual entry or AI import from PDF, DOCX, HTML, or Markdown (Groq by default, Gemini optional)
- **Contest builder** — assign questions across all 5 NSMQ rounds, publish with session code
- **Live contest engine** — timers, KaTeX rendering, offline answer queue, realtime ready screen
- **Admin live monitor** — start/end contest, watch student progress
- **Analytics & export** — scoring, POTD marking, charts, CSV/PDF reports

## Auth model

| Role | How accounts are created | How they sign in |
|------|--------------------------|------------------|
| **Admin (coach)** | Self-signup at `/admin/signup` | Email + password at `/admin/login` |
| **Student** | Admin creates login at `/admin/students` | Username + password + session code at `/contest` |

Student usernames map to internal Supabase Auth emails (`username@nsmq.student.local`). Students never see or type that email — they only use the username their coach gave them.

## Quick start

### 1. Clone and install

```bash
git clone https://github.com/NasamuAlhassan/nsmq-platform.git
cd nsmq-platform
npm install
```

On Windows, if `npm install` fails with `ENOTEMPTY`, use:

```powershell
taskkill /F /IM node.exe
.\scripts\setup.ps1
```

### 2. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and create a project.
2. Open **SQL Editor** and run migrations in order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_student_auth.sql`
   - `supabase/migrations/003_security_hardening.sql`
3. Enable **Realtime** for `contests` and `contest_students` (Database → Replication).
4. Optional: under **Authentication → Providers → Email**, disable “Confirm email” so sign-in works immediately without verification links.

### 3. Configure environment

```bash
cp .env.local.example .env.local
# or: cp .env.example .env.local
```

Open `.env.local` and replace every `your-...` placeholder. Templates: `.env.local.example` and `.env.example`.

| Variable | Placeholder in template | Description |
|----------|-------------------------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://your-project-id.supabase.co` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `your-supabase-anon-key` | Anon/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | `your-supabase-service-role-key` | Service role key (server only) |
| `STUDENT_SESSION_SECRET` | `your-long-random-secret-here` | Long random string (min 16 chars) for contest session cookies |
| `ADMIN_SIGNUP_CODE` | `choose-a-secret-invite-code` | Invite code required at `/admin/signup`. If unset, public signup is disabled |
| `AI_EXTRACT_PROVIDER` | `groq` | `groq` (default) or `gemini` — only the active provider’s key is used |
| `GROQ_API_KEY` | `gsk_your_groq_api_key_here` | [Groq console](https://console.groq.com/keys) — required when provider is `groq` |
| `GEMINI_API_KEY` | `your_gemini_api_key_here` | [Google AI Studio](https://aistudio.google.com/apikey) — required when provider is `gemini` (`AIza...` or `AQ...`) |

### 4. Run locally

```bash
npm run dev
```

| URL | Purpose |
|-----|---------|
| http://localhost:3000 | Home |
| http://localhost:3000/admin/signup | Create coach account |
| http://localhost:3000/admin/login | Coach sign in |
| http://localhost:3000/contest | Student sign in + join |

### 5. Full contest flow

1. Coach creates account at `/admin/signup` (or signs in at `/admin/login`).
2. **Students** → create logins (username + password) for each team member.
3. **Question Bank** → import documents or add questions manually.
4. **Contests** → build draft → assign questions → **Publish** (note the session code).
5. Students go to `/contest`, sign in with their credentials, enter the session code.
6. Coach opens **Live monitor** → **START CONTEST** when everyone is on the ready screen.
7. After the contest: **Mark POTD** → **Analytics** → compute scores → **Export** CSV/PDF.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `node scripts/create-admin.mjs [email] [password]` | Create admin via service role (optional) |

## Deploy to Vercel

1. Push to GitHub (see repo above).
2. Import the project at [vercel.com](https://vercel.com).
3. Add all environment variables from `.env.local.example`.
4. Deploy — Next.js is auto-detected.

## Project structure

```
src/
  app/
    admin/           # Coach console (signup, students, questions, contests, analytics)
    contest/         # Student flow (login, ready, play)
    api/auth/        # Admin signup, student join/logout
    api/admin/       # Protected coach APIs
  components/
  lib/
    auth-helpers.ts  # Username → internal student email
    supabase/        # Browser, server, and service clients
supabase/
  migrations/        # Database schema (run 001 then 002)
```

## Tech stack

- Next.js 14 (App Router)
- Tailwind CSS
- Supabase (Auth, Postgres, Realtime)
- Groq / Gemini (document question extraction — switch via `AI_EXTRACT_PROVIDER`)
- KaTeX, Recharts, `@react-pdf/renderer`

## Author

Prince Nasamu Alhassan — June 2026