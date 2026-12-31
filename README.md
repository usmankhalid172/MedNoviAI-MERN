# MedNoviAI

AI-powered healthcare and doctor-booking web app. Patients describe their
symptoms to an AI assistant for general triage guidance, browse doctor
profiles, and book appointments. Doctors manage their profile, availability
and appointments from a doctor portal.

> The AI assistant provides general guidance only. It is not a medical
> diagnosis. In an emergency, call Rescue 1122 or go to the nearest hospital.

## Tech stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS 4** with shadcn / base-ui components (`src/components/ui`)
- **Supabase** — authentication and database (Postgres with RLS)
- **Lucide** icons, **Sonner** toasts

## Getting started

Requirements: Node.js 20+ (CI uses Node 22) and npm.

```bash
npm ci
cp .env.example .env.local   # then fill in your values
npm run dev
```

Open http://localhost:3000.

## Environment variables

See `.env.example`. All variables are public (`NEXT_PUBLIC_*`) browser
configuration — never put service-role keys or other secrets in them.

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon (public) key |
| `NEXT_PUBLIC_API_URL` | Base URL of the separately deployed API used by the API client and chatbot |
| `NEXT_PUBLIC_API_BASE_URL` | Optional chatbot-specific API override; defaults to `NEXT_PUBLIC_API_URL` |

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run db:doctor-profile` | Apply the doctor-profile migration helper script |

CI (`.github/workflows/ci.yml`) runs `npm ci`, lint and build on every push
and pull request to `dev`. Please make sure all three pass locally before
opening a pull request — and always commit `package-lock.json` changes
together with `package.json` changes so `npm ci` stays in sync.

## Routes

| Route | Purpose |
|---|---|
| `/` | Landing page with featured doctors |
| `/chat` | AI symptom assistant |
| `/doctors`, `/doctors/[id]` | Doctor directory and profiles |
| `/appointment/book`, `/appointment/confirm` | Booking flow |
| `/login`, `/signup` | Patient / doctor authentication |
| `/patient/dashboard`, `/patient/appointments`, `/patient/profile` | Patient portal |
| `/doctor/dashboard`, `/doctor/appointments`, `/doctor/availability`, `/doctor/profile` | Doctor portal |
| `/privacy`, `/terms` | Privacy policy and terms of service |

API routes live under `src/app/api/` (AI chat, appointments, doctor profile).

## Project structure

```
src/
  app/          Routes (App Router), API routes, global styles
  components/   UI components (ui/ = shadcn primitives, shared/, chat/, doctors/, doctor/, appointments/, auth/)
  context/      Auth context (Supabase session)
  hooks/        useAuth, useAiChat, useDebounce
  lib/          Supabase client, API clients, doctor/appointment helpers
  services/     AI service client
  types/        Shared TypeScript types
supabase/       SQL migrations and helper scripts for the Supabase schema
```

## Database

Schema changes live in `supabase/` as SQL files. Apply them to your Supabase
project through the Supabase SQL editor or CLI, in filename/date order, and
add new changes as new files rather than editing ones already applied.
