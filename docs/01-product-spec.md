# 01 — Product Specification: Buildemics Student Public Directory

## 1. Executive Summary & Problem Statement

Buildemics pairs school students (Grades 6–12) with working PhD mentors for real, 10-week research projects. Currently, students lack a unified, credible, and search-discoverable public venue to showcase their investigations, technical prototypes, and skills—and external visitors, universities, mentors, and AI search engines cannot easily browse or cite Buildemics student work.

The **Buildemics Student Public Directory** is a live, deployed web application where:
1. Any school student can sign in, explicitly opt in via a revocable consent switch, upload a PDF resume and/or project details, and have an LLM transform those unstructured inputs into a clean, editable profile card.
2. Students who have completed a Buildemics PhD-mentored programme receive a verified **"Buildemics Researcher"** badge and are featured first across the directory.
3. Anyone can browse, filter, and run natural-language searches across published profiles without logging in, while AI search assistants (ChatGPT, Perplexity, Google AI) can directly crawl, read, and cite every public student page.

---

## 2. Target Personas & User Roles

| Role | Persona Description | Primary Jobs-to-be-Done (JTBD) | Access Scope |
| :--- | :--- | :--- | :--- |
| **Anonymous Visitor** | Prospective parents, PhD mentors, college admissions readers, recruiters, or peer students | Browse featured Buildemics alumni, search by natural-language topic or skill, open full student profiles, and share links | Read-only access to `/`, `/students/[slug]`, `/sitemap.xml`, `/llms.txt` |
| **AI Search Crawler** | ChatGPT Search, Perplexity, Google AI Overviews, OpenAI/Anthropic crawlers | Discover all public profile URLs cleanly, parse semantic HTML and `schema.org/Person` JSON-LD without executing client JS, and accurately cite student research | Read-only SSR HTML + machine endpoints (`/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`) |
| **Student (`STUDENT`)** | High school / middle school student (Grades 6–12), either Buildemics alumnus or general student | Sign in, control public visibility consent, upload messy PDF resumes or project links, review/edit AI-structured fields, hide private fields (email/school), and publish | Authenticated access to `/dashboard` and `/api/profile/*` for their own profile only |
| **Admin (`ADMIN`)** | Buildemics programme coordinator or assignment evaluator | View all student profiles, verify consent status, and toggle the **"Buildemics Researcher"** badge to pin alumni first | Authenticated access to `/admin` and `/api/admin/*` |

---

## 3. Scope Matrix

| Priority | Feature / Capability | Reference |
| :--- | :--- | :--- |
| **In-Scope (MVP / P0)** | Email/password sign-up & sign-in plus one-click Evaluator Demo login `[ASSUMPTION]` (see [DEC-002](./decisions-log.md#dec-002)) | `FR-001` |
| **In-Scope (MVP / P0)** | Explicit, revocable public directory consent toggle (`publicConsent` defaults to `false`) | `FR-002` |
| **In-Scope (MVP / P0)** | PDF resume upload (up to 5 MB) and project input (links or short descriptions) | `FR-003` |
| **In-Scope (MVP / P0)** | LLM-powered structured profile extraction handling messy/incomplete resumes gracefully | `FR-004` |
| **In-Scope (MVP / P0)** | 3-step student workspace (`/dashboard`) with editable fields and sticky live card preview | `FR-005` |
| **In-Scope (MVP / P0)** | Public directory (`/`) with search, structured filters (skill, subject, grade, researcher-only), and interactive cards | `FR-007` |
| **In-Scope (MVP / P0)** | Featured Buildemics Researchers top band + top-pinned ordering + verified badge | `FR-008` |
| **In-Scope (MVP / P0)** | Server-rendered student profile pages (`/students/[slug]`) with clean slug URLs | `FR-010` |
| **In-Scope (MVP / P0)** | LLM-indexability suite: SSR HTML, `schema.org/Person` JSON-LD, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`, `/robots.txt` | `FR-011` |
| **In-Scope (MVP / P0)** | Admin badge management route (`/admin`) with instant verification toggles | `FR-013` |
| **In-Scope (P1 — Included Nice-to-Haves)** | Per-field privacy controls (`showSchool`, `showEmail`) enforced across UI, API, JSON-LD, and `llms.txt` | `FR-006` |
| **In-Scope (P1 — Included Nice-to-Haves)** | Weighted lexical + domain-synonym natural-language search (e.g., *"students who did climate research"*) with clickable example chips | `FR-009` |
| **In-Scope (P1 — Included Nice-to-Haves)** | Share button, Copy Link feedback, and dynamic `1200×630` Open Graph preview image per profile | `FR-012` |
| **In-Scope (P1 — Included Nice-to-Haves)** | 10 realistic seeded student profiles (4 verified public, 5 unverified public, 1 private) `[ASSUMPTION]` (see [DEC-007](./decisions-log.md#dec-007)) | `FR-014` |
| **Post-MVP (P2 — Deferred)** | Google OAuth production provisioning (button scaffolded; email + demo login active for deadline), mentor endorsement quotes, PDF download storage on S3/R2, custom domain email verification | Out of initial release |
| **Explicitly Out of Scope** | Direct student-to-visitor messaging, payment/programme application flows, multi-tenant school portals, custom profile photo cropping/moderation pipelines | N/A |

---

## 4. Core User Journeys & Flows

### Journey A: New Student Onboarding → AI Extraction → Publishing
1. **Sign In (`/login`)**: Student clicks `Create Profile` on `/` → enters email + password (or clicks `Continue as Demo Student`) → redirects to `/dashboard`.
2. **Consent Opt-In (Step 1)**: Student sees `Show my profile in the Buildemics public directory` switched **OFF** by default. Student toggles it **ON** (persisted immediately via [PATCH /api/profile/consent](./03-core-logic-and-api.md#patch-apiprofileconsent)).
3. **Upload Inputs (Step 2)**: Student drops a PDF resume (`<= 5 MB`) and/or adds a GitHub URL or project description, then clicks `✦ Extract & Build Card with AI`.
4. **AI Structuring & Editing (Step 3)**: System extracts text, calls the LLM with a strict JSON schema, and populates Name, Grade, School, Primary Subject, Headline, Research Question, Skills, Projects, and Links. Student edits any inaccuracies, optionally toggles `School` or `Email` visibility, watches the sticky right-hand directory card update live, and clicks `Publish Changes`.
5. **Live Verification**: Student clicks `View Live Page ↗` to open `/students/[slug]`, and sees their card listed on `/`.

### Journey B: Revoking Consent (Unpublishing)
1. Logged-in student visits `/dashboard` and switches `Show my profile in the Buildemics public directory` **OFF**.
2. System updates `publicConsent = false`, invalidates Next.js route caches (`/`, `/students/[slug]`, `/sitemap.xml`, `/llms.txt`), and removes the student from public search, directory cards, sitemap, and `llms.txt`.
3. Any visitor opening `/students/[slug]` receives HTTP `404` rendered with the clean Private/Not Found screen.

### Journey C: Public Discovery & Natural-Language Search
1. Visitor opens `/` without logging in.
2. Page immediately displays the **Featured Buildemics Researchers** band (4 verified alumni) and the **All Students** grid below (with verified Buildemics Researchers pinned first).
3. Visitor clicks a query chip (e.g., `climate research`) or types `"students who did climate research"` and optionally filters by `Grade`, `Subject`, `Skill`, or `Buildemics Researchers only`.
4. Directory ranks matching profiles with verified Buildemics Researchers pinned ahead of non-featured matches. Visitor clicks a card → opens SSR `/students/[slug]` → clicks `Share Profile` to copy link or inspect Open Graph preview.

### Journey D: Admin Verification Toggle
1. Admin/Evaluator navigates to `/admin` (using Admin demo login or admin role session).
2. Admin toggles `Buildemics Researcher` **ON** for an unverified student (e.g., Sana Patel).
3. System updates `isBuildemicsResearcher = true`, revalidates `/`, `/students/[slug]`, and `/llms.txt`, and shows a confirmation toast. Sana Patel immediately appears in the Featured band and pins to the top of directory results.

### Failure & Recovery Flows
* **Scanned / Image-Only PDF**: If `unpdf` extracts fewer than 40 characters, API returns `200` with a clear non-blocking warning (`"We couldn't read selectable text from this PDF—try pasting a short project summary or filling fields manually."`) without crashing the form.
* **LLM Timeout / Rate Limit**: After a 20-second timeout, system falls back to deterministic heuristic extraction (regex email/links/headings) with a `PARTIAL` status banner allowing immediate manual editing.
* **Duplicate Name Slug Collision**: Slug generator deterministically appends `-2`, `-3`, or a short 4-char suffix so publishing never fails on common names.

---

## 5. Functional Requirements

| ID | Requirement | Verifiable Acceptance Criteria |
| :--- | :--- | :--- |
| **FR-001** | **Student Authentication** | Users can register (`email`, `password >= 8 chars`, `name`), log in, log out, or click `Continue as Demo Student` on `/login`. Invalid credentials return `401`. Protected routes (`/dashboard`) redirect unauthenticated requests to `/login`. |
| **FR-002** | **Revocable Public Consent** | Exact label `"Show my profile in the Buildemics public directory"` controls `StudentProfile.publicConsent`. New profiles default to `false`. Toggling `false` immediately excludes the profile from `/`, `/api/directory`, `/students/[slug]` (returns `404`), `/sitemap.xml`, and `/llms.txt`. |
| **FR-003** | **Resume & Project Uploads** | Students can upload `.pdf` files (`<= 5 MB`, MIME verified as `application/pdf`) and add project entries (URL or plain text up to 4,000 chars). Oversized or non-PDF files return `400` with actionable feedback. |
| **FR-004** | **AI Structured Profile Extraction** | `POST /api/profile/extract` parses uploaded PDF text + project notes via LLM into validated JSON (`fullName`, `grade`, `school`, `primarySubject`, `headline`, `researchQuestion`, `skills[]`, `projects[]`, `links{}`). Messy resumes (missing grade, unconventional headings, bullet fragments) populate available fields and leave missing fields empty/nullable without hallucinating facts. |
| **FR-005** | **Editable Profile Workspace & Live Preview** | `/dashboard` displays a 3-step horizontal progress bar (`1. Consent` → `2. Upload` → `3. Review & Publish`), editable inputs for every extracted field including add/remove skills and projects, and a sticky right-hand preview card that reflects edits in `< 50 ms` client-side. |
| **FR-006** | **Per-Field Privacy Controls** | Students can independently toggle `showSchool` (default `true`) and `showEmail` (default `false`). When `false`, the field is strictly stripped server-side from public API payloads, SSR HTML, JSON-LD, Open Graph images, and `llms.txt`. |
| **FR-007** | **Public Directory & Structured Filters** | `/` requires zero authentication. Visitors can filter by `subject`, `grade` (`6`–`12`), `skill`, and `researchersOnly`, combine filters with search queries, view live result counts, and clear all filters in one click. |
| **FR-008** | **Featured Buildemics Researchers** | Students with `isBuildemicsResearcher = true` display the `"Buildemics Researcher"` badge, appear in the dedicated top **Featured Buildemics Researchers** showcase band on `/`, and always sort ahead of non-featured students in all directory and search views. |
| **FR-009** | **Natural-Language Lexical & Synonym Search** | Queries such as `"students who did climate research"` or `"brain signals controlling robots"` return topically relevant students even when exact query words do not match verbatim, powered by fast deterministic weighted lexical + domain-synonym search (`DEC-011`). Four clickable example chips populate and execute search live. |
| **FR-010** | **SSR Public Profile Pages & Clean URLs** | Each public student has a canonical URL `/students/[slug]` (e.g., `/students/ananya-rao`) rendered server-side via Next.js App Router. Initial HTTP response HTML contains full name, headline, research question, projects, skills, and links without requiring client JS execution. |
| **FR-011** | **LLM-Indexable Discovery Suite** | Every public `/students/[slug]` embeds valid `application/ld+json` (`schema.org/Person` with `knowsAbout`, `affiliation` if `showSchool=true`, `url`, `description`, and `hasCredential`/`award` if Buildemics Researcher). Dynamic `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`, and `/robots.txt` expose only `publicConsent = true` profiles and disallow `/dashboard`, `/admin`, and `/api/*`. |
| **FR-012** | **Share Button & Open Graph Image** | `/students/[slug]` includes a `Share Profile` button (copies canonical URL with toast feedback) and a live preview widget. Dynamic route `/students/[slug]/opengraph-image` serves a valid `1200×630` PNG branded with Buildemics' luminous gradient, student name, badge, research question, and top 3 skills. |
| **FR-013** | **Admin Badge Verification Panel** | `/admin` lists all profiles (public and private) with KPI counts (`Total`, `Buildemics Researchers`, `Publicly Consented`), search/filter tabs (`All`, `Verified`, `Unverified`), and an instant toggle switch that persists `isBuildemicsResearcher` and refreshes public caches. |
| **FR-014** | **Seeded Student Profiles** | Database seed script populates 10 realistic Grades 8–12 student profiles (4 verified Buildemics Researchers public, 5 general students public, 1 private profile for admin/consent contrast), with zero lorem ipsum and zero external embedding calls. |

---

## 6. Non-Functional Requirements

| Category | Target / Standard |
| :--- | :--- |
| **Performance** | Directory `/` LCP `< 2.0s`; SSR profile `/students/[slug]` TTFB `< 400ms` (cached/revalidated); AI extraction endpoint p95 `< 8s` (hard timeout `20s`). |
| **Security & Privacy** | Passwords hashed with `bcryptjs` (cost 10); HTTP-only, `SameSite=Lax`, `Secure` JWT cookies (`jose`); strict server-side DTO projection preventing accidental leakage of `email`, `school`, or `passwordHash`; parameterized Prisma queries only. |
| **Accessibility** | WCAG 2.1 AA compliance: `>= 4.5:1` text contrast, full keyboard navigation, visible Spark Purple focus rings, ARIA landmarks, and `aria-live="polite"` status announcements. |
| **Responsiveness** | Fully usable across Mobile (`390px`), Tablet (`768px`), and Desktop (`1440px`) viewports without horizontal overflow. |
| **Reliability & Observability** | Structured JSON error responses across all `/api/*` routes; AI extraction audit logging in `AiExtractionLog`; zero unhandled promise rejections. |

---

## 7. Edge Cases & Guardrails

* **Consent OFF While Verified**: If an admin marks a student as `isBuildemicsResearcher = true` while `publicConsent = false`, the profile MUST remain completely hidden from `/`, `/students/[slug]`, `/sitemap.xml`, and `/llms.txt`. Consent always overrides featured status.
* **Empty Directory / Zero Search Matches**: Display a calm, actionable empty state (`"No students match those filters"`) with a single `Reset all filters` pill button.
* **Incomplete Manual or AI Profiles**: A student cannot flip `Publish` if `fullName` is empty; `grade`, `school`, and `researchQuestion` are optional/gracefully omitted on cards when blank.
* **Concurrent Edits**: Dashboard saves use last-write-wins with optimistic UI disabled during in-flight mutation (`isSaving` button lock) to prevent double-submission races.
* **Malicious Links in Resumes**: All user/AI-extracted URLs (`github`, `portfolio`, `paperUrl`, `repoUrl`) are sanitized to allow ONLY `http://` or `https://` protocols—rejecting `javascript:` and `data:` URIs.
* **Prompt Injection via Resume PDF**: System prompt strictly treats PDF text as untrusted user data delimited by XML tags (`<untrusted_resume_text>`) and forces structured JSON output validated by Zod.