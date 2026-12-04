# 02 — Data Model

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o| StudentProfile : "owns (1:1)"
    StudentProfile ||--o{ Project : "showcases (1:N)"
    StudentProfile ||--o{ UploadArtifact : "ingests (1:N)"
    StudentProfile ||--o{ AiExtractionLog : "audits (1:N)"

    User {
        string id PK "cuid()"
        string email UK "lowercase trimmed"
        string passwordHash "bcrypt hash"
        string name
        UserRole role "STUDENT | ADMIN"
        datetime createdAt
        datetime updatedAt
    }

    StudentProfile {
        string id PK "cuid()"
        string userId FK,UK "references User.id"
        string slug UK "e.g. ananya-rao"
        string fullName
        string initials "2 chars e.g. AR"
        int grade "6..12 nullable"
        string school "nullable"
        string primarySubject
        string headline
        string researchQuestion "nullable"
        string cohortNote "nullable"
        string[] skills "normalized tags"
        json links "{github,portfolio,scholar,orcid,resumeUrl}"
        boolean publicConsent "default false"
        boolean showSchool "default true"
        boolean showEmail "default false"
        boolean isBuildemicsResearcher "default false"
        datetime publishedAt "nullable"
        datetime createdAt
        datetime updatedAt
    }

    Project {
        string id PK "cuid()"
        string profileId FK "references StudentProfile.id"
        string title
        string roleBadge "nullable e.g. Lead Author"
        string description
        string metricsHighlight "nullable"
        string[] skills
        string repoUrl "nullable"
        string paperUrl "nullable"
        string demoUrl "nullable"
        int sortOrder "default 0"
        datetime createdAt
        datetime updatedAt
    }

    UploadArtifact {
        string id PK "cuid()"
        string profileId FK "references StudentProfile.id"
        ArtifactKind kind "RESUME_PDF | PROJECT_LINK | PROJECT_TEXT"
        string fileName "nullable"
        string mimeType "nullable"
        int fileSizeBytes "nullable"
        string sourceUrl "nullable"
        text rawText "extracted or pasted text"
        datetime createdAt
    }

    AiExtractionLog {
        string id PK "cuid()"
        string profileId FK "references StudentProfile.id"
        string provider "gemini | openai | fallback"
        string model
        ExtractionStatus status "SUCCESS | PARTIAL | FAILED"
        string[] warnings
        int latencyMs
        datetime createdAt
    }
```

---

## 2. Canonical Entity Schemas

### 2.1 `User` (`users`)
| Field | Type | Constraints / Indexes | Default | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `String` | `PRIMARY KEY` | `cuid()` | Immutable identifier |
| `email` | `String` | `UNIQUE`, `NOT NULL`, `INDEX` | — | Normalized to lowercase + trimmed on write |
| `passwordHash` | `String` | `NOT NULL` | — | `bcryptjs` hash (10 rounds); never returned in any API DTO |
| `name` | `String` | `NOT NULL`, max 120 chars | — | Display name used to initialize `StudentProfile.fullName` |
| `role` | `UserRole` | `NOT NULL` | `STUDENT` | Controls access to `/admin` and `/api/admin/*` |
| `createdAt` | `DateTime` | `NOT NULL` | `now()` | UTC timestamp |
| `updatedAt` | `DateTime` | `NOT NULL` | `@updatedAt` | UTC timestamp |

### 2.2 `StudentProfile` (`student_profiles`)
| Field | Type | Constraints / Indexes | Default | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `String` | `PRIMARY KEY` | `cuid()` | Immutable identifier |
| `userId` | `String` | `UNIQUE`, `FOREIGN KEY -> User.id` | — | Strict 1:1 profile per user account |
| `slug` | `String` | `UNIQUE`, `NOT NULL`, `INDEX` | — | URL-safe kebab-case slug (`^[a-z0-9-]+$`, 3–80 chars) |
| `fullName` | `String` | `NOT NULL`, max 120 chars | — | Rendered on cards, profile header, JSON-LD, and `llms.txt` |
| `initials` | `String` | `NOT NULL`, max 2 chars | Computed | Uppercase 1–2 char monogram (`Ananya Rao` → `AR`) |
| `grade` | `Int?` | `CHECK (grade BETWEEN 6 AND 12)` | `null` | School grade level |
| `school` | `String?` | max 160 chars | `null` | Stripped from all public outputs when `showSchool = false` |
| `primarySubject` | `String` | `NOT NULL`, max 100 chars | `"Interdisciplinary Research"` | Primary filter category (e.g., `Climate & Earth`, `Computational Neuroscience & Robotics`) |
| `headline` | `String` | `NOT NULL`, max 280 chars | `""` | 1–2 line summary displayed on directory cards |
| `researchQuestion` | `String?` | max 280 chars | `null` | Featured luminous callout question on `/students/[slug]` |
| `cohortNote` | `String?` | max 180 chars | `null` | Optional PhD mentorship context for Buildemics Researchers |
| `skills` | `String[]` | `NOT NULL`, max 20 items | `[]` | Deduplicated, trimmed tags (max 40 chars each) |
| `links` | `Json` | `NOT NULL` | `{}` | Validated against `ProfileLinks` value object below |
| `publicConsent` | `Boolean` | `NOT NULL`, composite index | `false` | Master opt-in switch; nothing public when `false` |
| `showSchool` | `Boolean` | `NOT NULL` | `true` | Per-field privacy flag for `school` |
| `showEmail` | `Boolean` | `NOT NULL` | `false` | Per-field privacy flag for `User.email` |
| `isBuildemicsResearcher` | `Boolean` | `NOT NULL`, composite index | `false` | Admin-only verified badge & top-pinning flag |
| `publishedAt` | `DateTime?` | — | `null` | First timestamp when `publicConsent` became `true` |
| `createdAt` | `DateTime` | `NOT NULL` | `now()` | UTC timestamp |
| `updatedAt` | `DateTime` | `NOT NULL` | `@updatedAt` | Used as `<lastmod>` in `/sitemap.xml` |

### 2.3 `Project` (`projects`)
| Field | Type | Constraints / Indexes | Default | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `String` | `PRIMARY KEY` | `cuid()` | Immutable identifier |
| `profileId` | `String` | `FOREIGN KEY -> StudentProfile.id`, `INDEX` | — | Cascade delete with profile |
| `title` | `String` | `NOT NULL`, max 160 chars | — | Project or research paper title |
| `roleBadge` | `String?` | max 40 chars | `null` | Compact badge (e.g., `Lead Author`, `$38 BOM`, `Preprint`) |
| `description` | `String` | `NOT NULL`, max 1200 chars | — | Technical abstract or summary |
| `metricsHighlight` | `String?` | max 180 chars | `null` | Optional Lavender inset highlight strip |
| `skills` | `String[]` | `NOT NULL`, max 10 items | `[]` | Project-specific technical tags |
| `repoUrl` | `String?` | `https?://` validated | `null` | GitHub/GitLab link |
| `paperUrl` | `String?` | `https?://` validated | `null` | Preprint/paper/documentation link |
| `demoUrl` | `String?` | `https?://` validated | `null` | Live demo or build log link |
| `sortOrder` | `Int` | `NOT NULL` | `0` | Ascending display order on `/students/[slug]` |
| `createdAt` | `DateTime` | `NOT NULL` | `now()` | UTC timestamp |
| `updatedAt` | `DateTime` | `NOT NULL` | `@updatedAt` | UTC timestamp |

### 2.4 `UploadArtifact` (`upload_artifacts`)
| Field | Type | Constraints / Indexes | Default | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `String` | `PRIMARY KEY` | `cuid()` | Immutable identifier |
| `profileId` | `String` | `FOREIGN KEY -> StudentProfile.id`, `INDEX` | — | Cascade delete with profile |
| `kind` | `ArtifactKind` | `NOT NULL` | — | `RESUME_PDF`, `PROJECT_LINK`, or `PROJECT_TEXT` |
| `fileName` | `String?` | max 255 chars | `null` | Original filename for `RESUME_PDF` |
| `mimeType` | `String?` | max 100 chars | `null` | Must equal `application/pdf` when `kind = RESUME_PDF` |
| `fileSizeBytes` | `Int?` | `CHECK (fileSizeBytes <= 5242880)` | `null` | 5 MB hard cap |
| `sourceUrl` | `String?` | `https?://` validated | `null` | External URL for `PROJECT_LINK` |
| `rawText` | `String` (`@db.Text`) | `NOT NULL`, max 40,000 chars | — | Parsed PDF text or user-entered description fed to LLM |
| `createdAt` | `DateTime` | `NOT NULL` | `now()` | UTC timestamp |

### 2.5 `AiExtractionLog` (`ai_extraction_logs`)
| Field | Type | Constraints / Indexes | Default | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `String` | `PRIMARY KEY` | `cuid()` | Audit record ID |
| `profileId` | `String` | `FOREIGN KEY -> StudentProfile.id`, `INDEX` | — | Cascade delete with profile |
| `provider` | `String` | `NOT NULL` | — | `"gemini"` \| `"openai"` \| `"fallback"` |
| `model` | `String` | `NOT NULL` | — | Exact model ID (e.g., `gemini-3.5-flash`, `gpt-4o-mini`, or Groq model) |
| `status` | `ExtractionStatus` | `NOT NULL` | — | `SUCCESS`, `PARTIAL`, or `FAILED` |
| `warnings` | `String[]` | `NOT NULL` | `[]` | Non-blocking user feedback messages |
| `latencyMs` | `Int` | `NOT NULL` | — | End-to-end extraction duration |
| `createdAt` | `DateTime` | `NOT NULL` | `now()` | UTC timestamp |

---

## 3. Enums & Shared Value Objects

```ts
export enum UserRole {
  STUDENT = "STUDENT",
  ADMIN = "ADMIN",
}

export enum ArtifactKind {
  RESUME_PDF = "RESUME_PDF",
  PROJECT_LINK = "PROJECT_LINK",
  PROJECT_TEXT = "PROJECT_TEXT",
}

export enum ExtractionStatus {
  SUCCESS = "SUCCESS",
  PARTIAL = "PARTIAL",
  FAILED = "FAILED",
}

export interface ProfileLinks {
  github?: string;    // https://...
  portfolio?: string; // https://...
  scholar?: string;   // https://...
  orcid?: string;     // https://...
  resumeUrl?: string; // https://...
}
```

---

## 4. Relationships, Cascades & Integrity Rules

* `User` → `StudentProfile`: `ON DELETE CASCADE`, `ON UPDATE CASCADE`. Deleting a user removes their profile and child records cleanly.
* `StudentProfile` → `Project`, `UploadArtifact`, `AiExtractionLog`: `ON DELETE CASCADE`.
* **Resume Replacement Policy**: Each profile retains at most **1 active `RESUME_PDF`** artifact and up to **10 `PROJECT_LINK`/`PROJECT_TEXT`** artifacts. Uploading a new PDF replaces the previous `RESUME_PDF` record inside a Prisma transaction.
* **Hard Delete vs. Soft Delete**: Deleting an individual `Project` or `UploadArtifact` performs a hard delete. Unpublishing a profile never deletes data; it sets `publicConsent = false`.

---

## 5. Data Lifecycle, Indexing Strategy & Seed Requirements

### 5.1 Required Database Indexes
1. `@@index([publicConsent, isBuildemicsResearcher, updatedAt])` on `StudentProfile` — accelerates the primary directory query (`WHERE publicConsent = true ORDER BY isBuildemicsResearcher DESC, updatedAt DESC`).
2. `@@index([publicConsent, primarySubject, grade])` on `StudentProfile` — accelerates structured directory filters.
3. `@@unique([slug])` on `StudentProfile` — O(1) lookup for `/students/[slug]`.
4. `@@index([profileId, sortOrder])` on `Project` — ordered project fetch on profile pages.

### 5.2 Seed Data Contract (`prisma/seed.ts`)
`[ASSUMPTION]` To reconcile Page 1 showing 9 public students and Admin demonstrating both `Public` and `Private` consent states (see [DEC-007](./decisions-log.md#dec-007)), `prisma/seed.ts` MUST be idempotent (`upsert` by `email`) and seed **10 realistic profiles** + **1 admin account** + **1 demo student account**:

| # | Name | Slug | Grade | School | `showSchool` | `publicConsent` | `isBuildemicsResearcher` | Primary Subject |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Ananya Rao | `ananya-rao` | 12 | National Public School, Bengaluru | `true` | `true` | `true` | Computational Neuroscience & Robotics |
| 2 | Devansh Kulkarni | `devansh-kulkarni` | 11 | Delhi Public School, Pune | `true` | `true` | `true` | Agricultural AI |
| 3 | Meera Subramanian | `meera-subramanian` | 12 | Padma Seshadri Bala Bhavan | `false` | `true` | `true` | Machine Learning & Healthcare |
| 4 | Rohan Deshmukh | `rohan-deshmukh` | 10 | Dhirubhai Ambani International School | `true` | `true` | `true` | Climate & Earth |
| 5 | Sana Patel | `sana-patel` | 11 | Ahmedabad International School | `true` | `true` | `false` | Environmental Chemistry |
| 6 | Kabir Malhotra | `kabir-malhotra` | 9 | The Shri Ram School, Gurugram | `true` | `true` | `false` | Assistive Hardware |
| 7 | Zoya Khan | `zoya-khan` | 10 | Modern School, Barakhamba Road | `false` | `true` | `false` | Human-Computer Interaction |
| 8 | Aditya Menon | `aditya-menon` | 12 | PSBB Senior Secondary, Chennai | `true` | `true` | `false` | Computational Biology |
| 9 | Tara Nair | `tara-nair` | 8 | Greenwood High, Bengaluru | `true` | `true` | `false` | Astrophysics |
| 10 | Vikram Joshi | `vikram-joshi` | 11 | Delhi Public School, R.K. Puram | `true` | `false` | `false` | Renewable Energy Systems |

* **Demo Student Account**: `demo.student@buildemics.dev` / `Buildemics2026!` (owns a clean editable profile or Ananya Rao clone for instant evaluator testing).
* **Demo Admin Account**: `admin@buildemics.dev` / `AdminBuildemics2026!` (`role = ADMIN`).