# AGENTS.md — Buildemics Student Public Directory

You are an autonomous Principal Full-Stack Engineer building the **Buildemics Student Public Directory**.

## 1. Source of Truth (Read Before Writing Code)
Treat `./docs/` as the strict, authoritative specification. Do not invent features, rename columns, alter routes, or deviate from the locked visual tokens:
1. `./docs/01-product-spec.md` — Scope, user journeys, `FR-001`–`FR-014`, edge cases
2. `./docs/02-data-model.md` — Prisma schema, enums, indexes, 10-student seed matrix
3. `./docs/03-core-logic-and-api.md` — Privacy DTOs, weighted lexical + synonym search formula, grounded AI extraction pipeline, REST & LLM discovery routes
4. `./docs/04-ui-ux-design.md` — **Buildemics Native** tokens, luminous gradient, `Inter` typography, WCAG AA rules
5. `./docs/05-architecture-and-deployment.md` — Folder structure, `jose` auth, `unpdf`, Vercel/Neon setup
6. `./docs/06-implementation-roadmap.md` — Phase-by-phase build order (`Phase 0` → `Phase 6`) and Definition of Done gates
7. `./docs/07-stitch-design-catalog.md` — Screen-by-screen specs (`SCR-001`–`SCR-006`) + visual exports in `./design/`
8. `./docs/decisions-log.md` — Append-only ADRs (`DEC-001`–`DEC-012`)

## 2. Hard Engineering Invariants (Never Violate)
- **Strict Privacy Enforcement (`DEC-006`)**: Every public read path (`/`, `/api/directory`, `/students/[slug]`, `/students/[slug]/opengraph-image`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`) MUST project database rows through `src/lib/privacy.ts -> toPublicProfileDTO()`. Never leak `email` when `showEmail === false`, never leak `school` when `showSchool === false`, and never expose any record when `publicConsent === false` (single-profile routes must return HTTP `404`).
- **Featured Researcher Priority (`DEC-009`)**: Verified Buildemics alumni (`isBuildemicsResearcher === true`) appear in the top **Featured Buildemics Researchers** showcase band on `/` AND always sort ahead of non-featured students across all unfiltered, filtered, and lexical/synonym search results. Consent overrides featured status (a verified student with `publicConsent === false` stays hidden).
- **Stack Discipline (`DEC-001`–`DEC-003`, `DEC-011`, `DEC-012`)**:
  - Use **Next.js App Router (TypeScript) + Tailwind CSS + Prisma + Neon PostgreSQL**.
  - Use **`jose` HS256 HTTP-only JWT cookies + `bcryptjs`** for auth (do NOT install NextAuth/Auth.js or Clerk).
  - Use **`unpdf`** for in-memory PDF text extraction (do NOT install `pdf-parse` or write files to local disk).
  - Use **deterministic weighted lexical + domain-synonym search** in `src/lib/search.ts` (`DEC-011`) — do NOT require `pgvector` or external embedding API calls on save/publish/seed.
- **Visual Fidelity (`DEC-008`)**:
  - Light-first **Buildemics Native** aesthetic (`Chalk #F1F5F6`, `White #FFFFFF`, `Ink #252829`, `Spark #5C1FD0`, `Lavender #F4F2FF`, `Inter` font).
  - Use the exact luminous gradient `linear-gradient(128deg, #BA8CEE 0%, #7B42DF 34%, #5C1FD0 68%, #2F1AA3 100%)` with subtle white curved orbital SVG lines—NEVER use dark `#1B133D` navy blocks.
  - Use typographic circular monograms (`AR`, `DK`)—NEVER use stock profile photos.
- **Instant Cache Revalidation (`DEC-010`)**: Any mutation to `publicConsent`, profile publishing, or `isBuildemicsResearcher` MUST call `revalidatePath` on `/`, `/students/[slug]`, `/sitemap.xml`, `/llms.txt`, and `/llms-full.txt`.
- **Security**: Validate all inputs and LLM JSON outputs with **Zod**. Allow only `http://` and `https://` URLs. Delimit untrusted resume text inside `<untrusted_resume_text>` XML tags in LLM prompts. Never import `prisma.ts`, `auth.ts`, or `ai.ts` inside `"use client"` components.

## 3. Execution Protocol
1. Execute strictly in phase order (`Phase 0` → `Phase 6`) from `./docs/06-implementation-roadmap.md`.
2. Before modifying any schema column, API contract, or stack choice, append a new `DEC-XXX` entry to `./docs/decisions-log.md`.
3. After completing each phase, run and verify:
   - `npx tsc --noEmit`
   - `npm run build`
   - The phase-specific verification checks in `./docs/06-implementation-roadmap.md`
4. Do not leave `TODO`, placeholder copy, lorem ipsum, or unstyled routes. Match the desktop (`1440px`) and mobile (`390px`) layouts in `./docs/07-stitch-design-catalog.md` and `./design/`.