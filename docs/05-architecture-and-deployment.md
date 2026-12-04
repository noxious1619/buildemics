# 05 — Architecture & Deployment

## 1. System Architecture Diagram

```mermaid
flowchart TB
    subgraph Clients["Clients & Crawlers"]
        Browser["Student / Visitor / Admin Browser\n(Desktop & Mobile)"]
        AICrawlers["AI Search Crawlers\n(GPTBot, PerplexityBot, Google-Extended)"]
        SocialBots["Social Unfurlers\n(WhatsApp, LinkedIn, X, Slack)"]
    end

    subgraph Vercel["Vercel Edge & Serverless Runtime (Next.js App Router)"]
        SSR["SSR Pages & Metadata\n/ , /students/[slug] , /dashboard , /admin"]
        MachineRoutes["Discovery & OG Routes\n/sitemap.xml , /llms.txt , /llms-full.txt , /robots.txt\n/students/[slug]/opengraph-image"]
        API["Route Handlers (/api/*)\nAuth (jose JWT), Directory, Profile, Upload, Extract, Admin"]
        PDFParser["In-Memory PDF Parser\n(unpdf)"]
        SearchEngine["Deterministic Search Ranker\n(Weighted Lexical + Synonyms)"]
    end

    subgraph External["Managed Services"]
        Neon[("Neon PostgreSQL\n(Prisma ORM)")]
        LLM["LLM Extraction API\n(Gemini 3.5 Flash / OpenAI / Groq)"]
    end

    Browser --> SSR
    Browser --> API
    AICrawlers --> SSR
    AICrawlers --> MachineRoutes
    SocialBots --> MachineRoutes

    SSR --> Neon
    MachineRoutes --> Neon
    API --> Neon
    API --> PDFParser
    API --> SearchEngine
    API --> LLM
```

---

## 2. Tech Stack & Rationale

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Framework** | **Next.js 15 (App Router, TypeScript)** | Matches Buildemics' preferred stack; native SSR for LLM-indexability, built-in `sitemap.ts`, `robots.ts`, `opengraph-image.tsx`, and Route Handlers in one repo ([DEC-001](./decisions-log.md#dec-001)). |
| **Styling** | **Tailwind CSS v4 + Lucide Icons** | Direct mapping to Buildemics CSS design tokens, zero runtime CSS overhead, fast mobile responsiveness. |
| **Database & ORM** | **PostgreSQL (Neon) + Prisma ORM** | Preferred by Buildemics; type-safe schema, transactional updates, zero-config serverless pooling on Vercel. |
| **Authentication** | **Custom `jose` HS256 HTTP-only JWT + `bcryptjs`** | Zero beta-adapter friction, deterministic RBAC (`STUDENT` / `ADMIN`), instant one-click demo login ([DEC-002](./decisions-log.md#dec-002)). |
| **PDF Text Extraction** | **`unpdf` (Serverless PDF.js wrapper)** | Works reliably inside Vercel serverless functions without native binary or filesystem dependencies ([DEC-003](./decisions-log.md#dec-003)). |
| **AI Extraction** | **Google Gemini (`@google/genai`, `gemini-3.5-flash`) with OpenAI / Groq switch** | Fast, zero-temperature structured JSON extraction with evidence-quote verification, strict URL/email whitelisting, and deterministic regex fallback ([DEC-005](./decisions-log.md#dec-005), [DEC-012](./decisions-log.md#dec-012)). |
| **Directory Search** | **Deterministic Weighted Lexical + Domain-Synonym Ranker** | Instant, zero-dependency in-memory natural-language ranking with curated synonym expansion and strict researcher pinning ([DEC-011](./decisions-log.md#dec-011)). |
| **Validation** | **Zod** | Single schema source for API payloads, LLM output parsing, and dashboard form validation. |
| **Hosting** | **Vercel** | Native Next.js SSR, automatic HTTPS, instant preview deployments, zero-downtime rollbacks. |

---

## 3. Repository & Directory Structure

```text
buildemics-directory/
├── docs/                                # Source of Truth (this directory)
├── prisma/
│   ├── schema.prisma                    # Canonical Prisma schema (matches 02-data-model.md)
│   └── seed.ts                          # Idempotent 10-student + admin + demo seed
├── src/
│   ├── app/
│   │   ├── layout.tsx                   # Inter font, global metadata, ToastProvider
│   │   ├── globals.css                  # Design tokens & luminous gradient utilities
│   │   ├── page.tsx                     # SCR-001: Public Student Directory (SSR initial load)
│   │   ├── not-found.tsx                # SCR-006: Clean Private/404 fallback
│   │   ├── students/
│   │   │   └── [slug]/
│   │   │       ├── page.tsx             # SCR-002: SSR Public Profile + JSON-LD
│   │   │       └── opengraph-image.tsx  # Dynamic 1200x630 PNG via next/og
│   │   ├── dashboard/
│   │   │   └── page.tsx                 # SCR-003: Protected Student Workspace
│   │   ├── login/
│   │   │   └── page.tsx                 # SCR-004: Auth + Evaluator Demo Login
│   │   ├── admin/
│   │   │   └── page.tsx                 # SCR-005: Protected Admin Badge Panel
│   │   ├── sitemap.ts                   # Dynamic /sitemap.xml
│   │   ├── robots.ts                    # Dynamic /robots.txt
│   │   ├── llms.txt/route.ts            # Machine-readable /llms.txt
│   │   ├── llms-full.txt/route.ts       # Full Markdown digest /llms-full.txt
│   │   └── api/
│   │       ├── auth/{register,login,demo,logout,me}/route.ts
│   │       ├── directory/route.ts
│   │       ├── students/[slug]/route.ts
│   │       ├── profile/{me,consent,extract}/route.ts
│   │       ├── profile/uploads/{route.ts,[id]/route.ts}
│   │       └── admin/students/{route.ts,[id]/badge/route.ts}
│   ├── components/
│   │   ├── layout/                      # Navbar, Footer, OrbitalGradientBox
│   │   ├── directory/                   # HeroSearch, FeaturedBand, FilterBar, StudentCard
│   │   ├── profile/                     # ProfileHeader, ResearchCallout, ProjectCard, ShareOgWidget
│   │   ├── dashboard/                   # StepperBar, ConsentCard, UploadCard, ProfileEditor, LivePreview
│   │   ├── admin/                       # KpiStrip, VerificationTable, MobileVerificationList
│   │   └── ui/                          # PillButton, ToggleSwitch, MonogramAvatar, Toast
│   └── lib/
│       ├── prisma.ts                    # Singleton PrismaClient
│       ├── auth.ts                      # jose sign/verify, requireSession(), requireAdmin()
│       ├── privacy.ts                   # toPublicProfileDTO() & URL sanitizer
│       ├── pdf.ts                       # unpdf extraction wrapper
│       ├── ai.ts                        # Grounded LLM extraction + quote verification + regex fallback
│       ├── search.ts                    # Weighted lexical + domain-synonym ranker with featured pinning
│       ├── jsonld.ts                    # schema.org/Person builder
│       └── validation.ts                # Shared Zod schemas
├── .env.example
├── next.config.ts
└── package.json
```

**Module Boundary Rules**:
* Client components (`"use client"`) MUST NEVER import `prisma.ts`, `auth.ts`, or `ai.ts`.
* Public routes (`page.tsx`, `/api/directory`, `/api/students/[slug]`, `/llms.txt`, `/sitemap.ts`) MUST ALWAYS project records through `src/lib/privacy.ts`.

---

## 4. Authentication, Authorization & Security Posture

* **Session Mechanics**: `buildemics_session` cookie signed with HS256 (`AUTH_SECRET >= 32 bytes`), flags: `httpOnly: true`, `sameSite: "lax"`, `secure: process.env.NODE_ENV === "production"`, `path: "/"`, `maxAge: 604800`.
* **RBAC Enforcement**:
  * `requireSession()` reads & verifies cookie server-side; returns `401` on API routes or redirects to `/login` on Server Components.
  * `requireAdmin()` enforces `session.role === "ADMIN"`; returns `403` on API routes or redirects non-admins to `/dashboard`.
  * Ownership check: Every `/api/profile/*` handler scopes Prisma queries strictly by `where: { userId: session.userId }`.
* **OWASP Guardrails**:
  * Zod validation on every request body and query parameter.
  * PDF magic-byte verification (`%PDF-`) in addition to MIME type check before parsing.
  * Prompt-injection isolation via XML delimiters + strict JSON schema parsing + URL protocol allowlist (`http:` / `https:`).
  * Security headers in `next.config.ts`: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`.

---

## 5. Third-Party Integrations & Fallbacks

| Service | Purpose | Timeout | Fallback Strategy |
| :--- | :--- | :--- | :--- |
| **LLM Extraction API (Gemini / OpenAI / Groq)** | Parse raw resume/project text into grounded, evidence-verified profile JSON (`temperature: 0`, quote verification, URL/email whitelist) | `20s` | Deterministic regex/heuristic parser returns `status: "PARTIAL"` with warning so student can still edit and publish immediately. |
| **Neon PostgreSQL** | Primary persistent datastore | `10s` | Prisma connection pooling via Neon pooled URL (`DATABASE_URL`) + direct URL (`DIRECT_URL`) for migrations. |

---

## 6. Environment & Deployment Topology

### 6.1 Environment Variables (`.env.example`)
| Variable | Scope | Required | Example (Dummy) |
| :--- | :--- | :--- | :--- |
| `DATABASE_URL` | Server | Yes | `postgresql://user:pass@ep-demo-pooler.neon.tech/buildemics?sslmode=require` |
| `DIRECT_URL` | Server (Migrations) | Yes | `postgresql://user:pass@ep-demo.neon.tech/buildemics?sslmode=require` |
| `AUTH_SECRET` | Server | Yes | `replace-with-32-plus-byte-random-hex-string` |
| `NEXT_PUBLIC_SITE_URL` | Public + Server | Yes | `https://buildemics-directory.vercel.app` |
| `GEMINI_API_KEY` | Server | Yes* | `AIzaSyDummyKeyForExampleOnly` |
| `OPENAI_API_KEY` | Server | Optional* | `sk-proj-dummy-optional-fallback` |
| `GROQ_API_KEY` | Server | Optional* | `gsk_dummy-optional-groq-key` |
| `AI_PROVIDER` | Server | No | `gemini` (default), `openai`, or `groq` |

*\*At least one of `GEMINI_API_KEY`, `OPENAI_API_KEY`, or `GROQ_API_KEY` should be configured in production (otherwise the deterministic heuristic fallback runs with `status: "PARTIAL"`).*

### 6.2 Local Development Setup
```bash
npm install
cp .env.example .env.local
npx prisma migrate dev --name init
npx prisma db seed
npm run dev
```

### 6.3 Deployment & Rollback (Vercel)
* **Build Command**: `npx prisma generate && npx prisma migrate deploy && next build`
* **Post-Deploy Seed**: Run `npx prisma db seed` once against production Neon DB.
* **Observability**: Structured `console.error` JSON logs captured in Vercel Runtime Logs + `AiExtractionLog` table for extraction telemetry.
* **Rollback**: One-click instant promotion of the previous healthy deployment inside Vercel Deployments dashboard.