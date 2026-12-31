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

See `.env.example`. `NEXT_PUBLIC_*` variables are public browser
configuration — never put secrets in them. AI provider keys are
server-only and must stay unprefixed.

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon (public) key |
| `GEMINI_API_KEY` | Server-only. Primary AI triage provider (Google AI Studio) |
| `GEMINI_MODEL` | Optional, default `gemini-2.5-flash` |
| `GROQ_API_KEY` | Server-only. Fallback AI triage provider |
| `GROQ_MODEL` | Optional, default `llama-3.3-70b-versatile` |

At least one AI key is required for `/chat`. With neither configured,
`POST /api/ai/chat` returns `503 ai_not_configured` and the UI says so
honestly instead of faking an AI reply. (Phase 2 removed
`NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_API_BASE_URL` — chat, symptom-check,
conversations and intake no longer use the old external backend.)

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run unit tests (Vitest) |
| `npm run db:doctor-profile` | Apply the doctor-profile migration helper script |

CI (`.github/workflows/ci.yml`) runs `npm ci`, lint, tests and build on every push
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
  lib/          Supabase client, AI triage (lib/ai), role guard (lib/auth), doctor/appointment helpers
  proxy.ts      Server-side route guard for /doctor/* and /patient/*
  services/     AI service client
  types/        Shared TypeScript types
supabase/       SQL migrations and helper scripts for the Supabase schema
```

## Database

Schema changes live in `supabase/` as SQL files. Apply them to your Supabase
project through the Supabase SQL editor or CLI, in filename/date order, and
add new changes as new files rather than editing ones already applied.

## Phase 2 notes (AI + security)

- **AI triage** (`src/app/api/ai/chat/route.ts`, `src/lib/ai/`): Gemini
  primary, Groq fallback, structured JSON triage (summary, possible
  causes, recommended action/specialty, urgency, follow-ups). Replies in
  the patient's language (English / Roman Urdu / Urdu). Deterministic
  emergency red-flag detection runs before any AI call and always
  advises Rescue 1122. Preliminary guidance only — never a diagnosis,
  never prescriptions.
- **Single data source**: chat/symptom-check use the internal API route,
  conversation history is stored on-device (localStorage), intake
  summaries insert into Supabase `patient_intakes`.
- **Route guard** (`src/proxy.ts`): `/doctor/*` and `/patient/*` are
  protected server-side. The browser Supabase client stores the session
  in cookies (`@supabase/ssr`), so existing users sign in once more
  after upgrading.
- **Roles + doctor verification**: apply
  `supabase/migrations/20261231_profiles_roles_verification.sql` in the
  Supabase SQL editor. It creates `public.profiles` (server-side role,
  RLS, privilege-change trigger), adds `verification_status` +
  `pmdc_number` to `profiles` and `doctors`, auto-creates profiles on
  signup, and backfills existing users (existing doctors grandfathered
  as `verified` — review them manually). Until it is applied, the guard
  falls back to `user_metadata.role` and listings show everyone.
  New doctor signups collect a PMDC number and stay hidden from
  patients while `verification_status = 'pending'`; approve/reject by
  updating `profiles.verification_status` (and `doctors`) via SQL
  editor / service role until an admin panel exists.
- **WhatsApp reminders** are planned, not built — see
  `docs/WHATSAPP_REMINDERS_PLAN.md` (needs a provider + dedicated number).

## Phase 3 notes (launch prep)

- **Reviews**: patients review completed appointments once
  (`src/components/reviews/ReviewDialog.tsx`); doctor profiles show
  reviews + average. Needs the Phase 3 migration (below).
- **Admin panel** (`/admin`): guarded to `role = 'admin'` in profiles
  (user_metadata can never grant admin). Lists pending doctors with
  Approve/Reject and platform counts. Promote an admin via SQL:
  `update public.profiles set role='admin' where email='you@example.com';`
- **Slot locking**: partial unique index on
  `appointments(doctor_id, appointment_date, appointment_time)` for live
  statuses; the loser of a booking race gets "That time slot has just
  been booked" and returns to the slot picker.
- **SEO**: `/sitemap.xml`, `/robots.txt`, and static specialty landing
  pages at `/specialties/[specialty]` with FAQ JSON-LD, linking into
  `/doctors?specialty=<name>`. Set `NEXT_PUBLIC_SITE_URL` at deploy.
- **Urdu toggle (scoped)**: Navbar EN/اردو toggle (persisted) translates
  navbar + home hero/headings/CTAs with RTL on those sections. Remaining
  i18n scope: dashboards, booking, chat UI strings, Nastaliq font.
- **Payments**: no gateway integrated. Booking records pay-at-clinic vs
  advance JazzCash/Easypaisa preference only — see
  `docs/PAYMENTS_PLAN.md` for merchant-account options and blockers.
- **Migration**: apply
  `supabase/migrations/20261231_reviews_admin_slots_payments.sql` after
  the Phase 2 migration (reviews table + RLS, admin role/policies,
  slot index, `appointments.payment_method`). Not applied by Muse.
