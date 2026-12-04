# 06 — Implementation Roadmap

## 1. Build Strategy

Time-boxed vertical-slice execution optimized for the **3 December 2026, 11:59 PM IST** submission deadline (~6 hours remaining from 5:10 PM IST). Each phase ends with a runnable, verifiable slice so the project stays deployable at every milestone.

---

## 2. Dependency-Ordered Phases

### Phase 0: Project Scaffolding, Design Tokens & Database Foundation (~40 mins)
* **Dependencies**: None.
* **Deliverables Checklist**:
  * Initialize Next.js App Router + TypeScript + Tailwind CSS v4 + `Inter` font (`next/font/google`).
  * Configure `globals.css` with all Buildemics Native tokens and luminous gradient utilities from [04-ui-ux-design.md](./04-ui-ux-design.md).
  * Write `prisma/schema.prisma` matching [02-data-model.md](./02-data-model.md), run initial migration against Neon PostgreSQL.
  * Author idempotent `prisma/seed.ts` with 10 realistic student profiles, demo student account, and demo admin account (`FR-014`).
* **Verification & Test Plan**: `npx prisma migrate deploy && npx prisma db seed && npm run build` exits `0`; Prisma Studio confirms 10 `StudentProfile` rows (4 verified public, 5 unverified public, 1 private).
* **Definition of Done**: Clean build, seeded Neon DB reachable locally, shared UI primitives (`PillButton`, `MonogramAvatar`, `ToggleSwitch`, `Navbar`) rendered without hydration errors.

### Phase 1: Authentication, RBAC & Privacy Projection Layer (~40 mins)
* **Dependencies**: Phase 0.
* **Deliverables Checklist**:
  * Implement `src/lib/auth.ts` (`jose` JWT cookie sign/verify, `bcryptjs`, `requireSession`, `requireAdmin`).
  * Implement `src/lib/privacy.ts` (`toPublicProfileDTO`, URL protocol sanitizer).
  * Build Auth API routes: `/api/auth/{register,login,demo,logout,me}` (`FR-001`).
  * Build `/login` (`SCR-004`) matching desktop & mobile Stitch specs, including one-click `Continue as Demo Student` and `Open Admin Badge Panel` flows.
* **Verification & Test Plan**: Manual & curl tests verify: register creates private profile (`publicConsent = false`), bad password returns `401`, Demo Student login redirects to `/dashboard`, unauthenticated `/dashboard` redirects to `/login`.
* **Definition of Done**: Full auth lifecycle works end-to-end on desktop and `390px` mobile.

### Phase 2: Public Directory, Featured Band & Hybrid Semantic Search (~60 mins)
* **Dependencies**: Phase 0, Phase 1.
* **Deliverables Checklist**:
  * Implement `src/lib/search.ts` (hybrid embedding cosine similarity + lexical/synonym fallback + strict Buildemics Researcher pinning).
  * Build `GET /api/directory` (`FR-007`, `FR-008`, `FR-009`).
  * Build `/` (`SCR-001`) matching Buildemics Native desktop & mobile designs: Editorial Split Hero, Semantic Search bar + 4 clickable example chips, luminous gradient **Featured Buildemics Researchers** band (desktop 4-up / mobile swipe carousel), filter bar (`Subject`, `Grade`, `Skill`, `Buildemics Researchers only`), and 3-column All Students grid.
* **Verification & Test Plan**: Test `"students who did climate research"` returns Rohan Deshmukh (pinned first) + Sana Patel; verify `Meera Subramanian` and `Zoya Khan` omit school names; verify `Vikram Joshi` (`publicConsent = false`) never appears; verify zero horizontal overflow at `390px`.
* **Definition of Done**: Unauthenticated directory renders seeded profiles, filters accurately, and pins verified researchers first across every query.

### Phase 3: SSR Student Profile, LLM Indexing & Dynamic OG Images (~55 mins)
* **Dependencies**: Phase 1, Phase 2.
* **Deliverables Checklist**:
  * Build `GET /api/students/[slug]` and SSR `/students/[slug]` (`SCR-002`) with Research Question luminous callout, Research & Projects cards, Skills, Contact & Privacy note, and Share + Open Graph Preview widget (`FR-010`, `FR-012`).
  * Implement `src/lib/jsonld.ts` injecting `schema.org/Person` JSON-LD into `/students/[slug]` (`FR-011`).
  * Implement `/students/[slug]/opengraph-image.tsx` (`1200×630` PNG) (`FR-012`).
  * Implement `/sitemap.ts`, `/robots.ts`, `/llms.txt/route.ts`, `/llms-full.txt/route.ts`, and `not-found.tsx` (`FR-011`).
* **Verification & Test Plan**:
  * `curl -s http://localhost:3000/students/ananya-rao` contains full HTML text + valid JSON-LD block.
  * `curl -I http://localhost:3000/students/vikram-joshi` returns `404`.
  * Verify `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt`, and `/students/ananya-rao/opengraph-image` return `200` with zero hidden schools/emails leaked.
* **Definition of Done**: All 5 machine/social endpoints pass curl & JSON-LD validation checks cleanly.

### Phase 4: Student Dashboard, PDF Upload & AI Extraction Pipeline (~75 mins)
* **Dependencies**: Phase 1, Phase 3.
* **Deliverables Checklist**:
  * Implement `src/lib/pdf.ts` (`unpdf`) and `src/lib/ai.ts` (LLM structured extraction with Zod + regex fallback + embedding generation).
  * Build `/api/profile/{me,consent,uploads,uploads/[id],extract}` (`FR-002`, `FR-003`, `FR-004`, `FR-006`).
  * Build `/dashboard` (`SCR-003`) matching desktop & mobile designs: 3-step progress bar, revocable consent switch, PDF dropzone + project link/text input, `✦ Extract & Build Card with AI` loading/warning states, editable form + per-field `showSchool`/`showEmail` switches, and sticky live card preview (`FR-005`).
* **Verification & Test Plan**: Upload a real messy multi-column PDF resume → confirm accurate structured JSON fills form → edit headline → toggle `showSchool = false` → publish → verify live `/students/[slug]` and `/` update immediately → toggle consent OFF → verify `/students/[slug]` returns `404`.
* **Definition of Done**: Complete student flow works end-to-end with zero console errors and graceful fallback on an image-only PDF.

### Phase 5: Admin Researcher Badge Panel (~30 mins)
* **Dependencies**: Phase 1, Phase 2, Phase 3.
* **Deliverables Checklist**:
  * Build `GET /api/admin/students` and `PATCH /api/admin/students/[id]/badge` (`FR-013`).
  * Build `/admin` (`SCR-005`) with KPI strip (including luminous gradient Verified tile), search + `All / Verified / Unverified` tabs, desktop verification table, mobile card stack, and instant toast feedback.
* **Verification & Test Plan**: Log in as Admin → toggle `Sana Patel` ON → verify toast appears, KPI increments `4 -> 5`, and refreshing `/` places Sana Patel in the Featured band and pinned top row. Non-admin session visiting `/admin` redirects cleanly.
* **Definition of Done**: Admin badge mutation updates DB and public directory caches in `< 1s`.

### Phase 6: Production Deployment, Smoke Testing & Submission Assets (~45 mins)
* **Dependencies**: Phases 0–5.
* **Deliverables Checklist**:
  * Deploy to Vercel with production Neon DB and environment variables; run `npx prisma db seed` on production.
  * Execute full production smoke test on live URL (desktop `1440px` + Chrome DevTools mobile `390px`) across all 5 routes + `/llms.txt` + `/sitemap.xml` + `/opengraph-image`.
  * Run accessibility quick-check (keyboard tabbing, switch ARIA states, contrast).
  * Record crisp **1-minute walkthrough video** (login → consent → PDF upload → AI card build → edit/publish → public directory & semantic search → admin badge toggle) and draft the 5-line "What I'd build next" email to `siddhant@buildemics.com`.
* **Definition of Done**: Live public URL passes end-to-end demo cleanly before 11:30 PM IST (30-minute safety buffer before 11:59 PM IST hard cutoff).

---

## 3. Risk Register & Cut-Scope Fallbacks

| Risk | Severity | Mitigation / Cut-Scope Fallback |
| :--- | :--- | :--- |
| **Serverless PDF parsing failure on Vercel (`pdf-parse` native canvas errors)** | High | Use `unpdf` (pure JS serverless build). Fallback: keep plain-text resume paste option alongside PDF dropzone so demo never blocks. |
| **LLM API latency or free-tier rate limits during live demo** | High | Set `20s` hard timeout, cap prompt text at `24k` chars, and ship deterministic heuristic extractor (`src/lib/ai.ts`) so upload-to-card always completes. |
| **Embedding latency slowing directory search** | Medium | Timeout query embedding at `2.5s` and fall back seamlessly to lexical + curated research-synonym expansion (`climate`, `robotics`, `biotech`, `agri`). |
| **Time overrun past 10:30 PM IST** | Medium | Never cut P0s (`FR-001`–`FR-005`, `FR-007`, `FR-008`, `FR-010`, `FR-011`, `FR-013`). If pressed for time, keep `/students/[slug]/opengraph-image` static-template lightweight and use lexical+synonym semantic search without waiting on embedding backfills. |