# 07 — Stitch Design Catalog

## 1. Catalog Conventions

* **Screen ID Format**: `SCR-XXX` (Desktop `1440px` primary + Mobile `390px` responsive counterpart).
* **Asset Storage Convention**: Visual exports are stored inside `./design/` (`Buildemics Student Public Directory — Native.png`, `Student Profile — Ananya Rao.png`, `Student Dashboard — Ananya Rao.png`, `Student Login — Buildemics.png`, `Admin Researcher Badge Manager.png`, plus `— Mobile (390px).png` counterparts).
* **Sync Status Tags**:
  * `[SYNCED]` — Generated and visually approved in Stitch under the locked **Buildemics Native** + luminous purple gradient (`#BA8CEE` → `#5C1FD0` → `#2F1AA3`) design system.
  * `[PENDING_STITCH_EXPORT]` — Designed in Stitch; awaiting file export into `./design/`.
  * `[CODE_ONLY]` — Lightweight system state built directly in Tailwind reusing locked screen primitives.

---

## 2. Master Screen Index

| Screen ID | Screen Name | Route | User Role | Stitch Asset Path | Priority | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`SCR-001`** | Public Student Directory | `/` | Public / All | `./design/Buildemics Student Public Directory — Native.png`<br>`./design/Buildemics Student Public Directory — Mobile (390px).png` | P0 | `[SYNCED]` |
| **`SCR-002`** | Full Student Profile Page | `/students/[slug]` | Public / All | `./design/Student Profile — Ananya Rao.png`<br>`./design/Student Profile — Ananya Rao (Mobile 390px).png` | P0 | `[SYNCED]` |
| **`SCR-003`** | Student Dashboard & AI Builder | `/dashboard` | `STUDENT` | `./design/Student Dashboard — Ananya Rao.png`<br>`./design/Student Dashboard — Ananya Rao (Mobile 390px).png` | P0 | `[SYNCED]` |
| **`SCR-004`** | Student Sign In / Sign Up | `/login` | Public | `./design/Student Login — Buildemics.png`<br>`./design/Student Login — Buildemics (Mobile 390px).png` | P0 | `[SYNCED]` |
| **`SCR-005`** | Admin Researcher Badge Manager | `/admin` | `ADMIN` | `./design/Admin Researcher Badge Manager.png`<br>`./design/Admin Researcher Badge Manager — Mobile (390px).png` | P0 | `[SYNCED]` |
| **`SCR-006`** | Private / Not Found Fallback | `/students/[slug]` (404) | Public | Reuses `SCR-004` centered card primitive | P0 | `[CODE_ONLY]` |

---

## 3. Per-Screen Design Specifications

### `SCR-001` — Public Student Directory (`/`)
* **Purpose & Navigation**: Primary landing page and unauthenticated browse experience. Links out to `/students/[slug]` (card click), `/login` (`Log in`), and `/dashboard` or `/login` (`Create Profile`).
* **Layout Breakdown & Mapped Components** (from [04-ui-ux-design.md](./04-ui-ux-design.md)):
  * **Desktop (`1440px`)**: Public Editorial Navbar → Editorial Split Hero (Left: eyebrow, H1 *"Real research, built in **high school.**"*, `SemanticSearchBar` + 4 example chips; Right: Directory Snapshot metrics card) → Luminous Gradient **Featured Buildemics Researchers** band (4-column `FeaturedResearcherCard` row with subtle white orbital curves) → Chalk section with horizontal Filter Bar (`Subject`, `Skills`, Grade pills `All / 8–12`, `Buildemics Researchers only` switch) + 3-column `StudentDirectoryCard` grid.
  * **Mobile (`390px`)**: `56px` sticky navbar (`Create Profile` + `☰`) → Compact hero + single-row stats strip → full-width `SemanticSearchBar` + horizontal scrollable chips → Luminous Gradient **Featured** horizontal swipe carousel (`82%` card width with next card peeking) → 2-row compact filter bar → single-column `StudentDirectoryCard` stack.
* **API & Data Bindings**: SSR initial load via Prisma + `toPublicProfileDTO()`; interactive queries call [GET /api/directory](./03-core-logic-and-api.md#get-apidirectory).
* **UI States**:
  * `populated`: Shows 4 Featured cards + 9 public cards (verified pinned first).
  * `loading`: 6 pulsing Chalk/White skeleton cards matching exact card height.
  * `empty`: Centered white card (`"No students match those filters"`) + `Reset all filters` secondary pill.
  * `error`: Non-blocking warning strip with `Retry` button.

### `SCR-002` — Full Student Profile Page (`/students/[slug]`)
* **Purpose & Navigation**: Canonical, LLM-indexable student profile page. Entry from `/` cards, `/admin` `View ↗`, `/dashboard` `View Live Page ↗`, or external/AI search citations. Exit via `← Back to Directory` or external project links.
* **Layout Breakdown & Mapped Components**:
  * **Desktop (`1440px`)**: Public Editorial Navbar + Breadcrumb → White `rounded-3xl` Profile Header Card (`72px` monogram, Name, `Buildemics Researcher` pill, Grade/School respecting `showSchool`, bio headline, `Share Profile` gradient pill, `View Resume PDF` / external link pills) → 2-column grid (`65%` Left: Luminous Gradient Research Question callout card + `Research & Projects` cards with Lavender metrics inset; `35%` Sticky Right: `Skills & Tools` card, `Contact & Privacy` card noting hidden email when `showEmail=false`, and `Social Share Preview (Open Graph)` mini luminous card + `Copy Profile Link` button).
  * **Mobile (`390px`)**: Single-column stack: compact header (`56px` monogram, 2-col Share/Resume pills) → Luminous Research Question callout → stacked Project cards → Skills → Contact & Privacy → Open Graph preview widget.
* **API & Data Bindings**: Pure SSR load via Prisma + `toPublicProfileDTO()` + JSON-LD (`src/lib/jsonld.ts`); dynamic OG image at `/students/[slug]/opengraph-image`.
* **UI States**: `populated` (SSR HTML), `not-found/private` (renders `SCR-006` with HTTP `404`), `copied` (Share button shows `"✓ Link Copied"` for `2.5s`).

### `SCR-003` — Student Dashboard & AI Builder (`/dashboard`)
* **Purpose & Navigation**: Authenticated student workspace to manage consent, upload resume/projects, trigger AI extraction, edit fields, configure per-field privacy, and publish. Entry from `/login` or Navbar `My Dashboard`. Exit to `/students/[slug]` (`View Live Page ↗`) or `/` (`Directory`).
* **Layout Breakdown & Mapped Components**:
  * **Desktop (`1440px`)**: Authenticated Navbar → Top Horizontal `StepperBar` (`1. Consent` → `2. Upload` → `3. Review & Publish`) + `● Public in Directory` / `○ Private Draft` status pill → Split-Screen (`60%` Left: Card 1 `ConsentToggleSwitch`, Card 2 `ResumeDropzone` + project URL/text input + `✦ Extract & Build Card with AI` gradient pill, Card 3 editable form + `PrivacyFieldRow` for School & Email + skill pill editor + project rows + `Save Draft` / `Publish Changes`; `40%` Sticky Right: Real-time `StudentDirectoryCard` preview + 4-item Public Visibility Summary + luminous AI-indexing mini-banner).
  * **Mobile (`390px`)**: Single-column vertical flow with compact stepper (`Preview Card ↓` anchor link), stacked editor cards, live preview section underneath, and fixed bottom sticky 2-column action bar (`Save Draft` | `Publish Changes`).
* **API & Data Bindings**: [GET /api/profile/me](./03-core-logic-and-api.md), [PATCH /api/profile/consent](./03-core-logic-and-api.md#patch-apiprofileconsent), [POST /api/profile/uploads](./03-core-logic-and-api.md#post-apiprofileuploads), `DELETE /api/profile/uploads/[id]`, [POST /api/profile/extract](./03-core-logic-and-api.md#post-apiprofileextract), [PATCH /api/profile/me](./03-core-logic-and-api.md#patch-apiprofileme).
* **UI States**: `fresh-empty` (Consent OFF, empty dropzone), `extracting` (sparkle progress shimmer + locked CTA), `partial-warning` (amber alert banner on unreadable PDF), `saving`, `saved-toast`, `error`.

### `SCR-004` — Student Sign In / Sign Up (`/login`)
* **Purpose & Navigation**: Authentication gate + instant evaluator access. Entry from `/` (`Log in` / `Create Profile`) or redirect from `/dashboard`. Exit to `/dashboard` (student) or `/admin` (admin demo).
* **Layout Breakdown & Mapped Components**:
  * **Desktop (`1440px`) & Mobile (`390px`)**: Minimal top bar (`buildemics` mark + `← Back to Directory`) → Centered pure white `rounded-3xl` card (`max-w-[440px]`) over Chalk canvas with faint radial Lavender glow → Segmented pill tabs (`Log in` | `Create account`), Editorial H1 (*"Welcome back to **Buildemics.**"*), `Continue with Google` secondary pill (scaffolded/info state if OAuth unconfigured), Email/Password inputs, full-width luminous gradient `Log in →` pill, Lavender `EVALUATOR · DEMO ACCESS` inset box (`Continue as Demo Student` pill + `Open Admin Badge Panel →` link), and privacy reassurance footer.
* **API & Data Bindings**: [POST /api/auth/login](./03-core-logic-and-api.md#post-apiauthlogin), [POST /api/auth/register](./03-core-logic-and-api.md#post-apiauthregister), [POST /api/auth/demo](./03-core-logic-and-api.md#post-apiauthdemo).
* **UI States**: `login-tab`, `register-tab` (adds `Full Name` input), `submitting`, `auth-error` (inline red alert box).

### `SCR-005` — Admin Researcher Badge Manager (`/admin`)
* **Purpose & Navigation**: Admin panel for toggling `isBuildemicsResearcher` across all profiles. Entry from `/login` Admin shortcut or Navbar `Admin`. Exit to `/` (`View Public Directory ↗`) or `/students/[slug]` (`View ↗`).
* **Layout Breakdown & Mapped Components**:
  * **Desktop (`1440px`)**: Admin Navbar (`Admin` Lavender pill) → Header + 3 KPI tiles (`Total Profiles`, luminous gradient `Buildemics Researchers` tile, `Publicly Consented`) → Search + segmented filter pills (`All`, `Verified`, `Unverified`) → White `rounded-2xl` 5-column management table (`STUDENT`, `RESEARCH FOCUS`, `PUBLIC CONSENT`, `BUILDEMICS RESEARCHER` switch + live badge, `ACTION`) + floating bottom-right `ToastBanner`.
  * **Mobile (`390px`)**: Compact 3-column mini KPI row → stacked search & segmented tabs → thumb-friendly single-column student management cards replacing the desktop table.
* **API & Data Bindings**: [GET /api/admin/students](./03-core-logic-and-api.md#get-apiadminstudents), [PATCH /api/admin/students/[id]/badge](./03-core-logic-and-api.md#patch-apiadminstudentsidbadge).
* **UI States**: `populated`, `toggling-row` (per-row disabled switch during PATCH), `empty-filter`, `toast-updated`, `error`.

### `SCR-006` — Private / Not Found Profile Fallback (`/students/[slug]` 404) `[CODE_ONLY]`
* **Purpose & Navigation**: Rendered whenever a visitor accesses an invalid slug or a student revokes public consent (`publicConsent = false`).
* **Layout Breakdown**: Reuses `SCR-004`'s centered white `rounded-3xl` card on Chalk canvas with subtle lock icon, heading `"This profile is private or unavailable."`, 1-line explanation, and luminous gradient pill `"Browse Public Directory →"` linking to `/`.