# 03 — Core Logic & API Contracts

## 1. Core Domain Logic & Algorithms

### 1.1 Profile Visibility & Privacy Projection (Mandatory Server Invariant)
Every public read path (`/`, `/api/directory`, `/students/[slug]`, `/students/[slug]/opengraph-image`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`) MUST execute through a single pure helper `toPublicProfileDTO(profile, userEmail)`:

```ts
export interface PublicProfileDTO {
  slug: string;
  fullName: string;
  initials: string;
  grade: number | null;
  school: string | null;       // null whenever showSchool === false
  email: string | null;        // null whenever showEmail === false
  primarySubject: string;
  headline: string;
  researchQuestion: string | null;
  cohortNote: string | null;
  skills: string[];
  links: ProfileLinks;
  isBuildemicsResearcher: boolean;
  projects: PublicProjectDTO[];
  updatedAt: string;
}
```

**Hard Invariants:**
1. If `profile.publicConsent === false`, `toPublicProfileDTO` MUST NOT be emitted on any public route (single-profile routes return `404`).
2. If `profile.showSchool === false`, `school` is forced to `null` before serialization.
3. If `profile.showEmail === false`, `email` is forced to `null` before serialization.
4. `passwordHash`, `userId`, and `UploadArtifact.rawText` are NEVER exposed in public DTOs.

### 1.2 Directory Ordering & Weighted Lexical + Synonym Search Algorithm
Given query parameters `(q, subject, grade, skill, researchersOnly)`:
1. **Base Filter**: Fetch all profiles where `publicConsent = true`, applying exact filters for `subject`, `grade`, `skill` (case-insensitive array membership), and `researchersOnly`.
2. **No Search Query (`q` empty)**:
   * Sort deterministically by: `isBuildemicsResearcher DESC`, then `updatedAt DESC`, then `fullName ASC`.
3. **Non-Empty Query (`q` present)** (see [DEC-011](./decisions-log.md#dec-011)):
   * **Stopword Removal & Domain Synonym Expansion**: Strip common conversational stopwords (`students`, `who`, `did`, `research`, `about`, `with`, etc.) and expand remaining query tokens with a curated deterministic domain-synonym table (e.g., `climate` -> `heat-island, carbon, satellite, environmental, hydrology, emissions, solar`; `brain` -> `eeg, neural, neuroscience, bci, prosthetic`; `robots` -> `robotics, arm, embedded, actuator, autonomous`; `cancer` / `medical` -> `healthcare, diagnostics, histopathology, biology`; `farming` / `crops` -> `agricultural, soil, irrigation, leaf`).
   * **Weighted Lexical Score (`S_lex ∈ [0, 1]`)**: Compute tokenized weighted match (direct tokens at full weight `1.0`, expanded domain-synonym tokens at weight `0.65`) across `fullName` (`0.15`), `primarySubject` (`0.20`), `skills` (`0.25`), `headline` + `researchQuestion` (`0.20`), and `projects[].title + description` (`0.20`).
   * **Threshold**: Filter out profiles with `S_lex < 0.15` (unless an exact normalized substring match exists on name, subject, skill, headline, research question, or project text).
   * **Featured Priority Rule**: Partition matching profiles into `isBuildemicsResearcher = true` (sorted by `S_lex DESC`, then `updatedAt DESC`) followed by `isBuildemicsResearcher = false` (sorted by `S_lex DESC`, then `updatedAt DESC`). Verified Buildemics Researchers ALWAYS appear first among matching results, with zero external API latency.

### 1.3 Grounded AI Resume & Project Extraction Pipeline (DEC-012)
```mermaid
stateDiagram-v2
    [*] --> ArtifactsUploaded: PDF parsed via unpdf (<=5MB, %PDF-) + links/notes saved
    ArtifactsUploaded --> PreExtractWhitelist: Extract verbatim URLs & emails via regex
    PreExtractWhitelist --> LlmInvoke: Wrap rawText (<=24k chars) in <untrusted_resume_text>, temperature=0
    LlmInvoke --> SchemaValidate: Structured JSON + evidence quotes (Zod)
    SchemaValidate --> GroundingVerify: Valid JSON
    SchemaValidate --> HeuristicFallback: Invalid JSON / Timeout (>20s)
    GroundingVerify --> SanitizeUrls: Verify sourceQuotes in rawText; whitelist URLs/emails
    SanitizeUrls --> DraftReturned: Log AiExtractionLog & return draft
    HeuristicFallback --> DraftReturned: Regex extract name, skills, links + PARTIAL warning
    DraftReturned --> [*]
```

* **Provider & Model Selection**:
  * Default to `gemini-3.5-flash` via `@google/genai` (`GEMINI_API_KEY`).
  * Support OpenAI-compatible switching via `AI_PROVIDER` (`gemini` default, `openai` via `OPENAI_API_KEY`, or `groq` via `GROQ_API_KEY`).
* **Zero-Hallucination Guardrails**:
  1. **Temperature & Strict Nullability**: Call the LLM with `temperature: 0` and strictly nullable schema fields (`grade`, `school`, `researchQuestion`, `metricsHighlight`, `links.*`) so missing resume data returns `null` instead of guesses.
  2. **Evidence-Quote Verification**: Require the LLM to return verbatim `sourceQuote` substrings (`schoolEvidence`, `gradeEvidence`, and per-project `metricsEvidence`) alongside extracted facts. Deterministically verify server-side that every `sourceQuote` exists (case- and whitespace-normalized) inside `UploadArtifact.rawText`; reject any ungrounded field back to `null` and append a clear warning.
  3. **Strict URL & Email Whitelist**: Extract all URLs and emails from `rawText` (plus `UploadArtifact.sourceUrl`) via regex first; discard any LLM-returned URL or email not present verbatim in the student's uploaded artifacts.
  4. **Messy PDF & Outage Resilience**: Parse PDFs in-memory via `unpdf` (`<= 5 MB`, `%PDF-` magic-byte check), warn cleanly if `< 40` selectable characters exist (scanned PDF), wrap untrusted text in `<untrusted_resume_text>` XML tags, enforce a `20s` hard timeout, and fall back to a deterministic heuristic extractor (`status: "PARTIAL"`).
  5. **Normalization**: Deduplicate and normalize skills (e.g., `"python 3"`, `"Python"` → `"Python"`, cap at 12 skills), convert raw bullets into structured `projects[]` (max 6), allow only `http://` and `https://` URLs.

### 1.4 Slug & Initials Generation
* `slug`: Lowercase `fullName`, strip non-alphanumeric chars, replace spaces with `-`. If slug exists for a different `profileId`, append `-2`, `-3`, etc.
* `initials`: First letter of first token + first letter of last token (uppercase). Single-word names use first 2 characters.

---

## 2. API Conventions

* **Base URL**: `/api` (Next.js App Router Route Handlers).
* **Authentication**: Signed HTTP-only cookie `buildemics_session` (HS256 JWT via `jose`, 7-day expiry).
* **Content Type**: `application/json` for all endpoints except `POST /api/profile/uploads` (accepts `multipart/form-data` for PDF or `application/json` for links/text).
* **Standard Error Envelope**:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "PDF file must be 5 MB or smaller.",
    "details": { "field": "file", "maxBytes": 5242880 }
  }
}
```
* **Cache Invalidation**: Any write to consent, profile publish, or admin researcher badge MUST call `revalidatePath("/")`, `revalidatePath("/students/" + slug)`, `revalidatePath("/sitemap.xml")`, `revalidatePath("/llms.txt")`, and `revalidatePath("/llms-full.txt")`.

---

## 3. Endpoint Contracts

### Summary Index
| Method | Route | Auth / RBAC | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Create student account + empty private profile |
| `POST` | `/api/auth/login` | Public | Authenticate email/password & set session cookie |
| `POST` | `/api/auth/demo` | Public | One-click evaluator login (`student` or `admin`) |
| `POST` | `/api/auth/logout` | Authenticated | Clear session cookie |
| `GET` | `/api/auth/me` | Authenticated | Return current user & role |
| `GET` | `/api/directory` | Public | Search & filter public profiles + facet lists |
| `GET` | `/api/students/[slug]` | Public | Fetch single public profile DTO |
| `GET` | `/api/profile/me` | `STUDENT` / `ADMIN` | Fetch owner's full editable profile + uploads |
| `PATCH` | `/api/profile/consent` | `STUDENT` / `ADMIN` | Toggle `publicConsent` immediately |
| `PATCH` | `/api/profile/me` | `STUDENT` / `ADMIN` | Save edited profile, privacy flags, and projects |
| `POST` | `/api/profile/uploads` | `STUDENT` / `ADMIN` | Upload PDF resume or add project link/text |
| `DELETE` | `/api/profile/uploads/[id]` | `STUDENT` / `ADMIN` | Remove an uploaded artifact |
| `POST` | `/api/profile/extract` | `STUDENT` / `ADMIN` | Run AI extraction across uploaded artifacts |
| `GET` | `/api/admin/students` | `ADMIN` | List all profiles (public & private) + KPIs |
| `PATCH` | `/api/admin/students/[id]/badge` | `ADMIN` | Toggle `isBuildemicsResearcher` |

### Detailed Endpoint Specifications

#### `POST /api/auth/register`
* **Body**: `{ "name": "string (2..120)", "email": "string (email)", "password": "string (8..72)" }`
* **201 Response**: `{ "user": { "id": "string", "email": "string", "name": "string", "role": "STUDENT" }, "profileSlug": "string" }`
* **Errors**: `400 VALIDATION_ERROR`, `409 EMAIL_TAKEN`.

#### `POST /api/auth/login`
* **Body**: `{ "email": "string", "password": "string" }`
* **200 Response**: `{ "user": { "id": "string", "email": "string", "name": "string", "role": "STUDENT | ADMIN" } }`
* **Errors**: `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS`.

#### `POST /api/auth/demo`
* **Body**: `{ "persona": "student" | "admin" }`
* **200 Response**: Sets valid session cookie for seeded demo account and returns `{ "user": { ... }, "redirectTo": "/dashboard" | "/admin" }`.
* **Errors**: `400 VALIDATION_ERROR`, `503 DEMO_SEED_MISSING`.

#### `GET /api/directory`
* **Query Params**: `q?: string`, `subject?: string`, `grade?: number (6..12)`, `skill?: string`, `researchersOnly?: "true" | "false"`
* **200 Response**:
```json
{
  "featured": [ /* PublicProfileDTO[] where isBuildemicsResearcher === true */ ],
  "students": [ /* PublicProfileDTO[] matching query, researchers pinned first */ ],
  "total": 9,
  "searchMode": "lexical_synonym",
  "facets": {
    "subjects": ["Agricultural AI", "Climate & Earth"],
    "grades": [8, 9, 10, 11, 12],
    "skills": ["PyTorch", "Python", "Remote Sensing"]
  }
}
```
* **Errors**: `400 VALIDATION_ERROR`.

#### `GET /api/students/[slug]`
* **200 Response**: `{ "student": PublicProfileDTO }`
* **Errors**: `404 PROFILE_NOT_FOUND` (returned identically for nonexistent slugs and `publicConsent = false`).

#### `PATCH /api/profile/consent`
* **Body**: `{ "publicConsent": boolean }`
* **200 Response**: `{ "publicConsent": boolean, "publishedAt": "ISO-8601 | null", "slug": "string" }`
* **Errors**: `401 UNAUTHORIZED`, `400 VALIDATION_ERROR`.

#### `POST /api/profile/uploads`
* **Request A (`multipart/form-data`)**: `file` (PDF, `<= 5 MB`). Parses text via `unpdf` server-side.
* **Request B (`application/json`)**: `{ "kind": "PROJECT_LINK" | "PROJECT_TEXT", "sourceUrl"?: "https://...", "rawText": "string (10..4000)" }`
* **201 Response**: `{ "artifact": { "id": "string", "kind": "RESUME_PDF | PROJECT_LINK | PROJECT_TEXT", "fileName": "string | null", "fileSizeBytes": 248102, "sourceUrl": "string | null", "extractedCharCount": 3120 }, "warning": "string | null" }`
* **Errors**: `400 INVALID_FILE_TYPE`, `413 FILE_TOO_LARGE`, `401 UNAUTHORIZED`.

#### `POST /api/profile/extract`
* **Body**: `{ "artifactIds"?: string[] }` (if omitted, uses all artifacts attached to the current student's profile).
* **200 Response**:
```json
{
  "status": "SUCCESS",
  "warnings": [],
  "draft": {
    "fullName": "Ananya Rao",
    "grade": 12,
    "school": "National Public School, Bengaluru",
    "primarySubject": "Computational Neuroscience & Robotics",
    "headline": "Non-invasive EEG signal decoding for 4-DOF prosthetic robotic arm control using temporal CNNs.",
    "researchQuestion": "Can non-invasive EEG signals control a 4-DOF prosthetic robotic arm in real time?",
    "skills": ["PyTorch", "EEG Signal Processing", "Embedded C++"],
    "links": { "github": "[https://github.com/ananyarao-bci](https://github.com/ananyarao-bci)" },
    "projects": [
      {
        "title": "EEG-Guided 4-DOF Prosthetic Arm",
        "roleBadge": "Lead Author",
        "description": "...",
        "metricsHighlight": "91.4% intent classification accuracy · 42ms latency",
        "skills": ["PyTorch", "EEG Signal Processing"],
        "repoUrl": "[https://github.com/ananyarao-bci/eeg-arm](https://github.com/ananyarao-bci/eeg-arm)",
        "paperUrl": null,
        "demoUrl": null
      }
    ]
  }
}
```
* **Errors**: `400 NO_ARTIFACTS_FOUND`, `401 UNAUTHORIZED`, `429 RATE_LIMITED`.

#### `PATCH /api/profile/me`
* **Body**: Full editable profile payload (`fullName`, `grade`, `school`, `primarySubject`, `headline`, `researchQuestion`, `cohortNote`, `skills`, `links`, `showSchool`, `showEmail`, `projects[]`).
* **Behavior**: Validates with Zod, updates `StudentProfile` + replaces `Project` rows atomically inside `prisma.$transaction`, and revalidates public caches immediately (zero embedding API calls).
* **200 Response**: `{ "profile": OwnerProfileDTO }`
* **Errors**: `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`.

#### `GET /api/admin/students`
* **Query Params**: `q?: string`, `filter?: "all" | "verified" | "unverified"`
* **200 Response**: `{ "kpis": { "total": 10, "verified": 4, "public": 9 }, "students": AdminStudentRowDTO[] }`
* **Errors**: `401 UNAUTHORIZED`, `403 FORBIDDEN`.

#### `PATCH /api/admin/students/[id]/badge`
* **Body**: `{ "isBuildemicsResearcher": boolean, "cohortNote"?: string | null }`
* **200 Response**: `{ "id": "string", "slug": "string", "isBuildemicsResearcher": boolean, "cohortNote": "string | null" }`
* **Errors**: `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 PROFILE_NOT_FOUND`.

---

## 4. Machine-Readable & LLM-Indexing Routes

| Route | Content-Type | Behavior |
| :--- | :--- | :--- |
| `GET /robots.txt` | `text/plain` | Explicitly allows `User-agent: *`, `GPTBot`, `OAI-SearchBot`, `PerplexityBot`, `ClaudeBot`, `Google-Extended` on `/` and `/students/*`; disallows `/dashboard`, `/admin`, `/api/`. Declares `Sitemap: https://<host>/sitemap.xml`. |
| `GET /sitemap.xml` | `application/xml` | Lists `/` (`priority 1.0`) and every `publicConsent = true` profile `/students/[slug]` (`lastmod = updatedAt`, `priority 0.9` for Buildemics Researchers, `0.8` for general students). |
| `GET /llms.txt` | `text/markdown; charset=utf-8` | Follows `llmstxt.org` spec: H1 title, blockquote summary of Buildemics, section `## Featured Buildemics Researchers`, section `## All Public Student Profiles` listing `- [Full Name](url): Grade X · Subject — Headline (Skills: ...)` obeying `showSchool`/`showEmail` privacy rules, plus link to `/llms-full.txt`. |
| `GET /llms-full.txt` | `text/markdown; charset=utf-8` | `[ASSUMPTION]` Expanded single-document Markdown digest containing every public student's full research question, projects, metrics, and links so LLM crawlers can ingest the entire directory in one fetch (see [DEC-005](./decisions-log.md#dec-005)). |
| `GET /students/[slug]/opengraph-image` | `image/png` | Dynamic `1200×630` ImageResponse rendered via `next/og` in the luminous Buildemics gradient (`#BA8CEE` → `#5C1FD0` → `#2F1AA3`), displaying monogram, name, badge, research question, and top 3 skills. |

---

## 5. Concurrency, Idempotency & Rate Limits

* **AI Extraction Throttling**: In-memory sliding-window limiter (per `userId`: max `5` calls to `POST /api/profile/extract` per 10 minutes) to protect LLM API quota during demos.
* **Transactional Updates**: `PATCH /api/profile/me` wraps profile field update + `Project` replace in a single `prisma.$transaction` so partial saves never leave orphaned projects.
* **Client Double-Submit Guard**: Submit buttons (`Extract`, `Publish Changes`, `Toggle Badge`) lock until response resolves; `PATCH /api/profile/consent` and `PATCH /api/admin/students/[id]/badge` are strictly idempotent by design.