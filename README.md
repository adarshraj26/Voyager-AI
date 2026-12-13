# Voyager AI — Intelligent Travel Planning Platform

A production-ready AI-powered travel planning platform built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Material UI (Material 3 Design System)**, **Tailwind CSS v4**, **Prisma + PostgreSQL**, **Auth.js v5**, **Google Gemini AI**, **Google Maps / Places / Routes / Geocoding**, **Open-Meteo Weather**, **Frankfurter Currency Exchange**, and **Recharts**.

---

## Core Features

1. **Google Material 3 Design System**: Custom light/dark M3 color roles (Deep Teal / Soft Emerald primary, Soft Blue secondary, tonal surfaces), rounded shape tokens, Framer Motion micro-interactions, and responsive desktop/tablet/mobile layouts.
2. **Landing Page & Destination Explorer (`/`, `/explore`)**: Interactive quick-start trip bar, curated destination recommender, budget comparison showcase, demo traveler stories, FAQ accordions, and full navigation.
3. **Authentication & Traveler Profile (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/profile`)**: Auth.js v5 with Google OAuth + bcrypt Email/Password credentials, Next.js 16 `proxy.ts` route protection, and saved traveler preferences (currency, language, pace, dietary, interests).
4. **6-Step Smart Trip Creation Wizard (`/trips/new`)**: Multi-city destination autocomplete, date validation, traveller counts, 3-tier budget selector + currency, 15+ interest & accessibility filters, and live streaming NDJSON backend progress updates.
5. **Gemini AI Itinerary Engine (`src/lib/ai/`)**: Provider-abstracted `AIProvider` + `GeminiAIProvider` generating structured JSON validated by Zod with automatic retries, place grounding, operating-hour respect, and neighborhood clustering.
6. **Three Complete Budget Plans (`LOW`, `MEDIUM`, `HIGH`)**: Instant tier switching and side-by-side comparison calculated directly from underlying activities, transit, and stay estimates.
7. **Trip Workspace (`/trips/[tripId]`)**:
   - **Overview**: KPI cards, highlights, local tips, and embedded AI Travel Assistant.
   - **Day-by-Day Itinerary**: Editable timeline with add/edit/reorder/remove/complete actions that automatically recalculate day & budget totals.
   - **Interactive Google Map**: Numbered day pins, hotel/restaurant/attraction differentiation, InfoWindows, and Google Routes API polylines.
   - **Smart Budget Management**: Recharts Bar & Pie charts, spending limit tracking, custom expenses, actual-vs-estimated tracking, and live currency conversion.
   - **AI Travel Assistant**: Context-aware Gemini copilot capable of answering trip questions and applying itinerary edits.
   - **Weather, Checklists & Safety**: Open-Meteo forecasts, rainy-day backups, smart packing checklist, document/visa checklist with official IATA link, local emergency contacts, PDF export (`jsPDF`), print styling, trip duplication, and revocable share links (`/share/[token]`).

---

## Environment Variables (`.env.example`)

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

| Variable | Required For | Notes |
| --- | --- | --- |
| `DATABASE_URL` | PostgreSQL + Prisma | Managed Postgres URL (Neon, Supabase, Railway, RDS, or local) |
| `AUTH_SECRET` | Auth.js v5 sessions | Generate via `npx auth secret` |
| `AUTH_URL` | Auth.js v5 callbacks | `http://localhost:3000` locally |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Google OAuth | Optional if using Email/Password only |
| `GEMINI_API_KEY` | AI itinerary & assistant | Primary LLM key from Google AI Studio |
| `GEMINI_MODEL` | Gemini model selection | Defaults to `gemini-3.5-flash-lite` |
| `GOOGLE_MAPS_SERVER_API_KEY` | Places, Routes, Geocoding | Server-side only; never exposed to browser |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Interactive Google Map JS | Client-side key; restrict by HTTP referrer in GCP |
| `OPEN_METEO_BASE_URL` | Weather forecasts | Keyless default (`https://api.open-meteo.com/v1`) |
| `EXCHANGE_RATE_API_URL` | Currency conversion | Keyless default (`https://api.frankfurter.app`) |
| `CLOUDINARY_*` | Image uploads | Optional |

---

## Database Setup (PostgreSQL + Prisma)

1. Ensure PostgreSQL is running and `DATABASE_URL` is configured in `.env`.
2. Generate the Prisma client and apply the initial migration:

```bash
npx prisma generate
npx prisma migrate dev
```

For production deployments, run:

```bash
npx prisma migrate deploy
```

---

## Local Development

```bash
npm install
npx prisma generate
npm run dev
```

Visit `http://localhost:3000`. You can inspect configured services at `GET /api/health`.

---

## Testing

- **Unit & Integration Tests (Vitest)**:
  ```bash
  npm test
  ```
- **TypeScript & Linting**:
  ```bash
  npm run typecheck
  npm run lint
  ```
- **End-to-End Tests (Playwright)**:
  ```bash
  npx playwright install chromium
  npm run build
  npm run test:e2e
  ```

---

## Deployment on Vercel

1. Provision a managed PostgreSQL database (e.g., Neon, Supabase, or Vercel Postgres).
2. Add all environment variables from `.env.example` in your Vercel Project Settings (set `AUTH_URL` and `NEXT_PUBLIC_APP_URL` to your production domain).
3. Add `https://<your-domain>/api/auth/callback/google` as an Authorized Redirect URI in Google Cloud Console if using Google OAuth.
4. Run `npx prisma migrate deploy` against your production database, then deploy (`vercel.json` runs `npx prisma generate && npm run build`).
