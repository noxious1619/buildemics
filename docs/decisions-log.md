# 08 — Architectural & Product Decisions Log (ADRs)

## 1. Governance Rules (Append-Only Policy)

1. This file is **append-only**. Never delete or rewrite historical decisions.
2. Any engineer or AI coding agent MUST add a new record (`DEC-XXX`) **before** changing the database schema, authentication mechanism, LLM provider, API contract, visual tokens, or scope boundaries.
3. If an existing decision is replaced, change its status to `Superseded by DEC-XXX` and reference it in the new entry.

---

## 2. Decision Index

| ID | Date | Title | Status | Affected Docs |
| :--- | :--- | :--- | :--- | :--- |
| **DEC-001** | 2026-12-03 | Next.js App Router + Neon PostgreSQL + Prisma Unified Stack | Accepted | `02`, `03`, `05`, `06` |
| **DEC-002** | 2026-12-03 | Lightweight `jose` HTTP-Only JWT Auth + One-Click Demo Access | Accepted | `01`, `02`, `03`, `05`, `07` |
| **DEC-003** | 2026-12-03 | Serverless PDF Parsing via `unpdf` (In-Memory, 5 MB Cap) | Accepted | `01`, `02`, `03`, `05` |
| **DEC-004** | 2026-12-03 | Hybrid Semantic Search via Stored Float Arrays (No `pgvector` Dependency) | Superseded by DEC-011 | `01`, `02`, `03`, `05` |
| **DEC-005** | 2026-12-03 | LLM Structured Extraction with Zod + Heuristic Fallback + `/llms-full.txt` | Accepted | `01`, `03`, `05` |
| **DEC-006** | 2026-12-03 | Mandatory Server-Side Privacy Projection (`toPublicProfileDTO`) | Accepted | `01`, `03`, `05` |
| **DEC-007** | 2026-12-03 | Seed 10 Student Profiles (9 Public + 1 Private) to Reconcile Directory & Admin | Accepted | `01`, `02`, `06`, `07` |
| **DEC-008** | 2026-12-03 | Lock "Buildemics Native" Visual Language & Luminous Brand Gradient | Accepted | `04`, `07` |
| **DEC-009** | 2026-12-03 | Featured Researchers Shown in Both Top Band & Pinned First in Grid | Accepted | `01`, `03`, `04`, `07` |
| **DEC-010** | 2026-12-03 | On-Demand Next.js Cache Revalidation (`revalidatePath`) on Visibility Mutations | Accepted | `01`, `03`, `05` |
| **DEC-011** | 2026-12-03 | Drop Vector Semantic Search for MVP (Deterministic Weighted Lexical + Synonym Search) | Accepted (Supersedes DEC-004) | `01`, `02`, `03`, `05` |
| **DEC-012** | 2026-12-03 | Grounded Anti-Hallucination Resume Extraction Pipeline | Accepted (Extends DEC-005) | `03`, `05` |

---

## 3. Decision Records

### DEC-001: Next.js App Router + Neon PostgreSQL + Prisma Unified Stack
* **Status**: Accepted | **Date**: 2026-12-03 | **Affected Docs**: `02-data-model.md`, `03-core-logic-and-api.md`, `05-architecture-and-deployment.md`, `06-implementation-roadmap.md`
* **Context**: The assignment requires a deployed public directory with server-rendered profile pages, dynamic `sitemap.xml`, `llms.txt`, and dynamic Open Graph images within a tight deadline, while noting Buildemics uses React/Next.js, Node, Postgres, and Prisma.
* **Decision**: Standardize on a single Next.js 15 App Router (TypeScript) repository deployed on Vercel backed by Neon PostgreSQL and Prisma ORM.
* **Alternatives Considered**: Separate Vite frontend + Express backend (rejected: breaks SSR/LLM-indexability without extra SSR infrastructure and doubles deployment surface).
* **Consequences**: Single deployment pipeline, native `sitemap.ts`/`opengraph-image.tsx` support, and full alignment with Buildemics' production stack.

### DEC-002: Lightweight `jose` HTTP-Only JWT Auth + One-Click Demo Access
* **Status**: Accepted | **Date**: 2026-12-03 | **Affected Docs**: `01-product-spec.md`, `02-data-model.md`, `03-core-logic-and-api.md`, `05-architecture-and-deployment.md`, `07-stitch-design-catalog.md`
* **Context**: Evaluators need frictionless access to test the full login → consent → upload → publish and admin badge flows without setting up OAuth credentials or checking inbox spam folders.
* **Decision**: Implement Email/Password auth using `bcryptjs` + HS256 HTTP-only cookies via `jose`, paired with a `POST /api/auth/demo` endpoint backing one-click `Continue as Demo Student` and `Open Admin Badge Panel` buttons on `/login`. Keep Google OAuth UI scaffolded as P2 post-MVP.
* **Alternatives Considered**: NextAuth v5 with Google OAuth only (rejected: requires OAuth callback domain configuration and blocks evaluators without personal Google logins); Clerk (rejected: external dashboard overhead and unnecessary vendor lock-in for a 1-day assignment).
* **Consequences**: Zero external auth dependencies, 100% explainable security code, instant evaluator testing.

### DEC-003: Serverless PDF Parsing via `unpdf` (In-Memory, 5 MB Cap)
* **Status**: Accepted | **Date**: 2026-12-03 | **Affected Docs**: `01-product-spec.md`, `02-data-model.md`, `03-core-logic-and-api.md`, `05-architecture-and-deployment.md`
* **Context**: Resumes uploaded in Vercel serverless functions cannot rely on persistent local disk storage, and legacy `pdf-parse` frequently crashes in serverless bundles due to test-file/canvas references.
* **Decision**: Parse uploaded PDFs (`<= 5 MB`) strictly in memory using `unpdf`, verify `%PDF-` magic bytes, persist only the extracted `rawText` and file metadata in `UploadArtifact`, and warn cleanly if `< 40` chars are extracted (image-only PDF).
* **Alternatives Considered**: Uploading raw PDFs to S3/Cloudflare R2 + external OCR service (rejected: unnecessary infra/cost complexity for MVP deadline).
* **Consequences**: Reliable Vercel serverless execution with zero external blob storage needed; image-only PDFs gracefully prompt manual text entry instead of failing silently.

### DEC-004: Hybrid Semantic Search via Stored Float Arrays (No `pgvector` Dependency)
* **Status**: Superseded by DEC-011 | **Date**: 2026-12-03 | **Affected Docs**: `01-product-spec.md`, `02-data-model.md`, `03-core-logic-and-api.md`, `05-architecture-and-deployment.md`
* **Context**: Semantic search (e.g., `"students who did climate research"`) is included in scope, but requiring the `pgvector` PostgreSQL extension adds migration fragility across environments.
* **Decision**: Store profile text embeddings directly as a native PostgreSQL `Float[]` column on `StudentProfile` and execute cosine similarity + lexical ranking in Node memory (`< 2ms` up to ~5,000 profiles), with automatic fallback to lexical + domain-synonym search if the embedding API times out (`> 2.5s`).
* **Alternatives Considered**: `pgvector` HNSW index or Pinecone (rejected: over-engineered for directory scale under 5,000 students); keyword-only `ILIKE` (rejected: fails semantic queries like `"climate research"` matching `"urban heat-island Sentinel-2"`).
* **Consequences**: Zero Postgres extension setup; resilient semantic search that never breaks the directory even during API outages.

### DEC-005: LLM Structured Extraction with Zod + Heuristic Fallback + `/llms-full.txt`
* **Status**: Accepted | **Date**: 2026-12-03 | **Affected Docs**: `01-product-spec.md`, `03-core-logic-and-api.md`, `05-architecture-and-deployment.md`
* **Context**: Assignment evaluation explicitly weights "AI quality (messy resumes handled sensibly)" and "LLM indexing (tell us what else you did beyond sitemap, JSON-LD, and llms.txt)."
* **Decision**: Enforce structured JSON output from Gemini (`gemini-2.5-flash`) or OpenAI (`gpt-4o-mini`) validated via Zod with XML-delimited prompt-injection guards and a deterministic regex fallback (`status: "PARTIAL"`). For LLM indexing beyond the minimum checklist, also ship `/llms-full.txt`, AI-crawler-explicit `/robots.txt` (`GPTBot`, `OAI-SearchBot`, `PerplexityBot`, `ClaudeBot`, `Google-Extended`), and semantic HTML5 `<article>`/`<section>` markup.
* **Alternatives Considered**: Unvalidated raw LLM JSON parsing (rejected: fragile on messy resumes).
* **Consequences**: High resilience against malformed resumes and superior single-fetch discoverability for AI search assistants.

### DEC-006: Mandatory Server-Side Privacy Projection (`toPublicProfileDTO`)
* **Status**: Accepted | **Date**: 2026-12-03 | **Affected Docs**: `01-product-spec.md`, `03-core-logic-and-api.md`, `05-architecture-and-deployment.md`
* **Context**: Hiding school or email purely in React JSX still leaks private fields inside Next.js RSC flight payloads, API JSON, `schema.org` JSON-LD, and `llms.txt`.
* **Decision**: Funnel every public data access through `toPublicProfileDTO()` on the server, nullifying `school` when `showSchool = false`, `email` when `showEmail = false`, and omitting the entire record when `publicConsent = false`.
* **Alternatives Considered**: Conditional rendering in frontend components (rejected: leaks sensitive minor student data in serialized HTML/JSON).
* **Consequences**: True end-to-end privacy enforcement across browsers, APIs, and AI crawlers.

### DEC-007: Seed 10 Student Profiles (9 Public + 1 Private) to Reconcile Directory & Admin
* **Status**: Accepted | **Date**: 2026-12-03 | **Affected Docs**: `01-product-spec.md`, `02-data-model.md`, `06-implementation-roadmap.md`, `07-stitch-design-catalog.md`
* **Context**: Initial UI drafts displayed 9 students on Page 1 (`/`) while showing 1 private student (`Zoya Khan`) on `/admin`, creating a count mismatch (`9` public vs. `8` public). The brief requests 8–10 seeded profiles.
* **Decision**: Seed **10 total student profiles**: keep all 9 designed profiles public (`publicConsent = true`, with 4 verified Buildemics Researchers and 2 with `showSchool = false`), and add a 10th seeded student (`Vikram Joshi`, `publicConsent = false`) to demonstrate private consent status cleanly on `/admin` and HTTP `404` behavior on `/students/vikram-joshi`.
* **Alternatives Considered**: Making Zoya Khan private (rejected: drops Page 1 grid from 9 clean 3×3 cards to an uneven 8 cards).
* **Consequences**: Clean 3×3 desktop grid on `/` (9 cards), exact alignment with the brief's "8 to 10 sample student profiles" guideline, and verifiable private-state behavior on `/admin`.

### DEC-008: Lock "Buildemics Native" Visual Language & Luminous Brand Gradient
* **Status**: Accepted | **Date**: 2026-12-03 | **Affected Docs**: `04-ui-ux-design-system.md`, `07-stitch-design-catalog.md`
* **Context**: Early dark-purple gradients (`#1B133D`) appeared too heavy compared to `buildemics.com`'s bright, modern lilac-to-deep visual identity.
* **Decision**: Lock the **Buildemics Native** editorial design language (Apple-clean light Chalk/White surfaces, `Inter`, typographic monograms—no stock photos) and replace dark navy blocks with the luminous brand gradient `linear-gradient(128deg, #BA8CEE 0%, #7B42DF 34%, #5C1FD0 68%, #2F1AA3 100%)` plus subtle white orbital curves and frosted violet glass inner cards.
* **Alternatives Considered**: Apple Minimal monochrome (less distinctive brand match) and dark midnight purple blocks (failed visual review).
* **Consequences**: All 10 Stitch screens (5 desktop + 5 mobile) share a cohesive, brand-faithful identity that satisfies WCAG AA contrast.

### DEC-009: Featured Researchers Shown in Both Top Band & Pinned First in Grid
* **Status**: Accepted | **Date**: 2026-12-03 | **Affected Docs**: `01-product-spec.md`, `03-core-logic-and-api.md`, `04-ui-ux-design-system.md`, `07-stitch-design-catalog.md`
* **Context**: The brief mandates that students who completed a Buildemics programme are featured first with a `"Buildemics Researcher"` badge.
* **Decision**: Render a dedicated **Featured Buildemics Researchers** showcase band above the fold on `/` AND enforce strict `isBuildemicsResearcher DESC` pinning across the main searchable/filterable directory grid below.
* **Alternatives Considered**: Top band only (loses priority ordering when filtering) or unified grid only (less immediate visual spotlight for Buildemics alumni).
* **Consequences**: Immediate brand showcase on initial load while guaranteeing verified alumni stay pinned first during every search or filter interaction.

### DEC-010: On-Demand Next.js Cache Revalidation (`revalidatePath`) on Visibility Mutations
* **Status**: Accepted | **Date**: 2026-12-03 | **Affected Docs**: `01-product-spec.md`, `03-core-logic-and-api.md`, `05-architecture-and-deployment.md`
* **Context**: Public pages and crawlers need fast SSR responses, yet revoking consent or toggling an admin badge must reflect immediately during the 1-minute demo and in production.
* **Decision**: Invoke `revalidatePath` synchronously inside `PATCH /api/profile/consent`, `PATCH /api/profile/me`, and `PATCH /api/admin/students/[id]/badge` across `/`, `/students/[slug]`, `/sitemap.xml`, `/llms.txt`, and `/llms-full.txt`, and mark `/students/[slug]` `dynamic = "force-dynamic"` if instant privacy revocation requires zero stale-while-revalidate window.
* **Alternatives Considered**: Timed ISR (`revalidate: 3600`) (rejected: causes revoked private profiles to remain visible for up to an hour).
* **Consequences**: Instant consent revocation and live admin badge updates with zero stale privacy leaks.

### DEC-011: Drop Vector Semantic Search for MVP (Deterministic Weighted Lexical + Synonym Search)
* **Status**: Accepted (Supersedes DEC-004) | **Date**: 2026-12-03 | **Affected Docs**: `01-product-spec.md`, `02-data-model.md`, `03-core-logic-and-api.md`, `05-architecture-and-deployment.md`, `AGENTS.md`
* **Context**: Maintaining stored `embedding Float[]` vectors requires external embedding API calls on every profile save, publish, and database seed, adding latency, API key failure modes, and schema complexity without materially improving discovery over a curated `< 5,000` student directory.
* **Decision**: Drop vector embeddings and `StudentProfile.embedding` entirely for MVP. Replace cosine similarity with **fast deterministic weighted lexical + domain-synonym search** (`src/lib/search.ts`), supporting natural-language queries (e.g., `"students who did climate research"`, `"brain signals controlling robots"`) via lightweight domain-synonym expansion paired with exact filters (`subject`, `grade`, `skill`, `researchersOnly`) and strict `isBuildemicsResearcher DESC` pinning.
* **Alternatives Considered**: Keeping `Float[]` embeddings with `text-embedding-004` (rejected: unnecessary API dependency on save/publish/seed flows and potential rate-limit/cold-start latency during search).
* **Consequences**: Instant, zero-dependency writes, seeds, and directory searches (`searchMode: "lexical_synonym"`); simpler Prisma schema without `embedding Float[]`.

### DEC-012: Grounded Anti-Hallucination Resume Extraction Pipeline
* **Status**: Accepted (Extends DEC-005) | **Date**: 2026-12-03 | **Affected Docs**: `03-core-logic-and-api.md`, `05-architecture-and-deployment.md`
* **Context**: Unstructured student PDFs often omit fields (grade, school, or quantitative metrics) or contain messy multi-column layouts and prompt-injection risks; generic LLM extraction can fabricate missing details or hallucinate URLs/emails.
* **Decision**: Lock in the following grounded extraction rules for `POST /api/profile/extract`:
  1. **Model**: Default to `gemini-3.5-flash` (`@google/genai`), with an OpenAI-compatible switch (`OPENAI_API_KEY` or Groq `GROQ_API_KEY` via `AI_PROVIDER`).
  2. **Deterministic Nullability**: Run inference at `temperature: 0` with strictly nullable fields (`grade`, `school`, `researchQuestion`, `metricsHighlight`, `links.*`) so missing resume data returns `null` instead of guesses.
  3. **Evidence-Quote Verification**: Require the LLM to return verbatim `sourceQuote` substrings (`schoolEvidence`, `gradeEvidence`, `project.metricsEvidence`) alongside extracted facts; deterministically verify server-side that every quote exists (case/whitespace-normalized) inside `UploadArtifact.rawText`, rejecting ungrounded fields back to `null` with a clear warning.
  4. **Strict URL/Email Whitelist**: Extract all URLs and emails from `rawText` via regex first; discard any LLM-returned URL/email not present verbatim in the student's uploaded artifacts.
  5. **Messy PDF & Outage Resilience**: Parse PDFs in-memory via `unpdf` (`<= 5 MB`, `%PDF-` magic-byte check), warn cleanly if `< 40` selectable characters exist (scanned PDF), wrap untrusted text in `<untrusted_resume_text>` XML tags, enforce a `20s` timeout, and fall back to a deterministic heuristic extractor (`status: "PARTIAL"`).
* **Alternatives Considered**: Unverified single-pass LLM JSON extraction (rejected: unacceptable risk of fabricated grades, schools, metrics, or URLs on incomplete student resumes).
* **Consequences**: Verifiably grounded AI extraction drafts with transparent warnings whenever evidence cannot be confirmed in the student's uploaded artifacts.