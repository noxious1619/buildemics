# Buildemics Student Public Directory

**Live Production Deployment:** [https://buildemics-x4tm.vercel.app](https://buildemics-x4tm.vercel.app)

- Public Directory: https://buildemics-x4tm.vercel.app/
- Student & Admin Login: https://buildemics-x4tm.vercel.app/login
- Sitemap: https://buildemics-x4tm.vercel.app/sitemap.xml
- LLM Discovery Index: https://buildemics-x4tm.vercel.app/llms.txt
- LLM Full Export: https://buildemics-x4tm.vercel.app/llms-full.txt

A public, LLM-indexable research directory for Grades 6–12 students built with **Next.js 15 App Router (TypeScript)**, **Tailwind CSS v4**, **Prisma ORM**, and **PostgreSQL**.

Students can sign in, manage revocable public directory consent and per-field privacy (`showSchool`, `showEmail`), upload PDF resumes or project links, and build an editable profile card using a grounded anti-hallucination AI extraction pipeline. Verified Buildemics programme alumni receive the **Buildemics Researcher** badge and always pin first across directory browsing and search.

---

## Key Capabilities

- **Public Directory (`/`)**:
  - **Featured Buildemics Researchers** showcase band (`OrbitalGradientBox` with frosted violet glass cards and mobile horizontal snap carousel).
  - Deterministic weighted lexical + domain-synonym search (`src/lib/search.ts`) supporting natural-language queries (e.g. `"students who did climate research"`, `"brain signals controlling robots"`) with zero external embedding API latency.
  - Structured filters for **Subject**, **Skill**, **Grade (6–12)**, and **Buildemics Researchers only**, strictly pinning verified researchers first (`DEC-009`).
- **SSR Student Profile & LLM Discovery (`/students/[slug]`)**:
  - Server-rendered HTML with `schema.org/Person` JSON-LD (`src/lib/jsonld.ts`, XSS-escaped `<` as `\u003c`).
  - Dynamic `1200×630` Open Graph image (`/students/[slug]/opengraph-image`).
  - Machine-readable discovery endpoints: `/sitemap.xml`, `/robots.txt`, `/llms.txt`, and `/llms-full.txt`.
  - Clean `404` fallback (`src/app/not-found.tsx`) for nonexistent or private (`publicConsent = false`) profiles.
- **Privacy Enforcement (`src/lib/privacy.ts`)**:
  - Every public read surface projects database rows through `toPublicProfileDTO()`: profiles with `publicConsent = false` are omitted (`404` on single routes), `school` is forced to `null` when `showSchool = false`, and `email` is forced to `null` when `showEmail = false`.
  - All consent, profile publish, and admin badge mutations immediately call `revalidatePath` across `/`, `/students/[slug]`, `/sitemap.xml`, `/llms.txt`, and `/llms-full.txt`.
- **Grounded Anti-Hallucination Resume Pipeline (`src/lib/pdf.ts`, `src/lib/ai.ts`)**:
  - In-memory PDF parsing via `unpdf` (`<= 5 MB`, `%PDF-` magic-byte check, `\u0000` cleanup, `< 40`-char scanned-PDF warning).
  - Prompt-injection isolation (`<untrusted_resume_text>` XML fences), `temperature: 0`, nullable JSON Schema (`gemini-3.5-flash` default with `gemini-3.5-flash-lite` retry and deterministic heuristic fallback returning `status: "PARTIAL"`).
  - Server-side `sourceQuote` verification on `grade`, `school`, and `projects[].metricsHighlight` + strict URL whitelist across profile and project links.
  - Serverless-safe DB-backed rate limiting via `AiExtractionLog` (`5` extractions per `10` minutes per profile).
- **Admin Verification Panel (`/admin`)**:
  - Role-gated (`ADMIN` only) management table + mobile cards to toggle the `Buildemics Researcher` badge with instant directory cache refresh.

---

## Tech Stack

- **Framework**: Next.js `15.5` (App Router, TypeScript)
- **Styling**: Tailwind CSS v4 + Lucide Icons (`Inter` via `next/font/google`)
- **Database**: PostgreSQL (Supabase / Neon) + Prisma ORM (`prisma@6`)
- **Auth**: Custom `jose` HS256 HTTP-only JWT cookies + `bcryptjs`
- **PDF & AI**: `unpdf` + `@google/genai` (with OpenAI / Groq compatible switch)

---

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your credentials:
   ```bash
   cp .env.example .env
   ```
   Required variables:
   - `DATABASE_URL` (pooled PostgreSQL connection string)
   - `DIRECT_URL` (direct/session PostgreSQL connection string for Prisma migrations & seed)
   - `AUTH_SECRET` (random secret, 32+ chars recommended)
   - `NEXT_PUBLIC_SITE_URL` (`http://localhost:3000` locally, `https://buildemics-x4tm.vercel.app` on Vercel)
   - `GEMINI_API_KEY` (or `OPENAI_API_KEY` / `GROQ_API_KEY` with `AI_PROVIDER`)
3. Run migrations and seed the 10 sample student profiles + demo accounts:
   ```bash
   npx prisma migrate dev --name init
   npx prisma db seed
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```

### Demo Accounts (Seeded)
- **Demo Student**: `demo.student@buildemics.dev` / `Buildemics2026!` (or one-click **Continue as Demo Student** on `/login`)
- **Demo Admin**: `admin@buildemics.dev` / `AdminBuildemics2026!` (or **Open Admin Badge Panel** on `/login`)

---

## Verification & Production Build

```bash
npx tsc --noEmit
npm run lint
npm run build
npm run start
```

With `npm run start` running on `http://localhost:3000`, run the full automated verification suite (`TC-01`–`TC-12`, privacy/RBAC, SEO/OG/LLM routes) and restore the clean 10-profile baseline:

```bash
npx tsx scripts/verify-production.ts
npx prisma db seed
```

---

## Vercel Deployment Notes

- Configure all variables from `.env.example` in Vercel Project Environment Variables (`NEXT_PUBLIC_SITE_URL=https://buildemics-x4tm.vercel.app`).
- `package.json` runs `prisma generate` on both `postinstall` and `build`.
- After deploying, run `npx prisma migrate deploy && npx prisma db seed` against the production database once.
