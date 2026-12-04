# 04 — UI/UX Design System (Buildemics Native)

## 1. Design Philosophy & Brand Tone

* **Aesthetic Direction**: **Buildemics Native — Apple Editorial Clean**. Light-first surfaces (`#F1F5F6` Chalk and `#FFFFFF` White) with generous negative space, crisp hairline borders, and disciplined typographic hierarchy. Zero gimmicky animations, bouncing icons, or cluttered widgets. Functional micro-transitions only (`150ms ease` border, elevation, and switch transitions).
* **Purple Discipline**: Purple is strictly the brand accent—never the flat background of every screen. Luminous purple gradients are reserved exclusively for primary pill CTAs, the Featured Buildemics Researchers showcase band, the single Research Question callout card, the Open Graph preview card, and the Admin verified KPI tile.
* **Avatar Policy**: No generic stock photography. All profiles render refined circular typographic monograms (`AR`, `DK`, `MS`) in Deep Purple (`#2F1AA3`) over soft Lavender (`#F4F2FF`).
* **Tone of Voice**: Plainspoken, academic, and evidence-first (mirroring `buildemics.com`). Frame work around concrete research questions and measurable findings rather than generic ed-tech buzzwords.

---

## 2. Design Tokens

### 2.1 Color Palette (Semantic Mapping)
| Token Name | CSS Variable | Hex / Value | Usage |
| :--- | :--- | :--- | :--- |
| **Spark (Primary)** | `--color-spark` | `#5C1FD0` | Active tabs, focus rings, verified badges, links, highlighted hero word, ON switches |
| **Deep (Primary Dark)** | `--color-deep` | `#2F1AA3` | Gradient end, monogram text, secondary hover contrast, dark frosted glass tint |
| **Lilac (Highlight)** | `--color-lilac` | `#BA8CEE` | Gradient start, dashed upload dropzone border, subtle highlights |
| **Ink (Text Primary)** | `--color-ink` | `#252829` | Headings, primary card titles, input text |
| **Slate (Text Muted)** | `--color-muted` | `#5B6166` | Subtitles, metadata lines, helper descriptions, table headers |
| **Chalk (Page Canvas)** | `--color-chalk` | `#F1F5F6` | Main page background across directory, dashboard, login, and admin |
| **Surface (Card)** | `--color-surface` | `#FFFFFF` | Elevated cards, inputs, navbar, filter bar |
| **Lavender (Tinted Surface)** | `--color-lavender` | `#F4F2FF` | Skill pills, avatar fills, privacy inset boxes, tab tracks, faint radial hero glow |
| **Border Hairline** | `--color-border` | `rgba(37, 40, 41, 0.08)` | Card borders, subtle section dividers |
| **Success** | `--color-success` | `#0F766E` / `#ECFDF5` | `● Public` consent status badge |
| **Warning** | `--color-warning` | `#B45309` / `#FFFBEB` | Partial AI extraction / unreadable PDF alert banner |
| **Destructive** | `--color-destructive` | `#DC2626` / `#FEF2F2` | Validation errors, remove artifact action |

### 2.2 Signature Luminous Brand Gradient (Locked)
```css
--gradient-buildemics: linear-gradient(128deg, #BA8CEE 0%, #7B42DF 34%, #5C1FD0 68%, #2F1AA3 100%);
--gradient-pill-cta: linear-gradient(90deg, #BA8CEE 0%, #5C1FD0 52%, #2F1AA3 100%);
--glass-violet-card: rgba(47, 26, 163, 0.28);
--glass-violet-inset: rgba(47, 26, 163, 0.36);
--glass-border: rgba(255, 255, 255, 0.20);
```
* **Orbital Line Motif**: Gradient hero/showcase containers include a subtle inline SVG overlay of 2 ultra-thin translucent white bezier curves (`stroke="rgba(255,255,255,0.14)"`, `strokeWidth="1.25"`) with 2 soft dots (`fill="rgba(255,255,255,0.45)"`) anchored to the right side—matching Buildemics' official brand graphics.

### 2.3 Typography Scale (`Inter` via `next/font/google`)
| Style Role | Desktop Size | Mobile Size | Weight | Line Height | Letter Spacing |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero H1** | `44px` (`2.75rem`) | `28px` (`1.75rem`) | `700` | `1.08` | `-0.03em` |
| **Page H1 / Callout** | `30px` (`1.875rem`) | `22px` (`1.375rem`) | `700` | `1.15` | `-0.025em` |
| **Section H2** | `20px` (`1.25rem`) | `18px` (`1.125rem`) | `600` | `1.25` | `-0.02em` |
| **Card Title** | `16px` (`1rem`) | `16px` (`1rem`) | `600` | `1.35` | `-0.01em` |
| **Body Default** | `14px` (`0.875rem`) | `14px` (`0.875rem`) | `400` | `1.55` | `0` |
| **Micro-Label / Eyebrow** | `11px` (`0.6875rem`) | `11px` (`0.6875rem`) | `600` | `1.2` | `+0.06em` (uppercase) |

### 2.4 Spacing, Radii, Elevation & Breakpoints
* **Spacing Scale**: `4px` base grid (`4, 8, 12, 16, 20, 24, 32, 48, 64`). Page max-width container: `1200px` (`px-4 sm:px-6 lg:px-8`).
* **Border Radii**: Inputs `12px` (`rounded-xl`), Standard Cards `16px` (`rounded-2xl`), Hero/Profile/Auth Containers `24px` (`rounded-3xl`), Buttons/Badges/Switches `9999px` (`rounded-full`).
* **Elevation**:
  * `shadow-card`: `0 1px 2px rgba(37, 40, 41, 0.04), 0 4px 16px rgba(37, 40, 41, 0.03)`
  * `shadow-card-hover`: `0 8px 24px rgba(92, 31, 208, 0.08)`
* **Z-Index Layers**: Base `0`, Sticky Header/Sidebar `20`, Sticky Mobile Action Bar `30`, Modal/Drawer `40`, Toast Notification `50`.
* **Breakpoints**: Mobile `< 640px` (designed against `390px`), Tablet `640px–1023px`, Desktop `>= 1024px` (designed against `1440px`).

---

## 3. Application Shell & Navigation Architecture

| Route | Shell Variant | Navbar Left | Navbar Center | Navbar Right |
| :--- | :--- | :--- | :--- | :--- |
| `/` | Public Editorial Shell | Buildemics mark + `buildemics` | `Directory` (active), `For Students` | `Log in` + gradient pill `Create Profile` (or avatar if signed in) |
| `/students/[slug]` | Public Editorial Shell | Buildemics mark + `buildemics` | `Directory`, `For Students` | `Log in` + `Create Profile` + sub-breadcrumb `← Back to Directory` |
| `/dashboard` | Authenticated Workspace Shell | Buildemics mark + `buildemics` | `Directory`, `My Dashboard` (active) | `View Live Page ↗` + monogram avatar + `Sign out` |
| `/login` | Minimal Focused Shell | Buildemics mark + `buildemics` | None | `← Back to Directory` |
| `/admin` | Admin Utility Shell | Buildemics mark + `buildemics` + `Admin` pill | `Directory`, `Dashboard`, `Admin` (active) | `View Public Directory ↗` + monogram avatar + `Sign out` |

On Mobile (`< 768px`), center nav links collapse into a clean slide-down drawer triggered by `☰`, keeping the brand mark and primary action pill visible in a `56px` sticky header.

---

## 4. Core Component Inventory

| Component | Required Interactive States | Specification Notes |
| :--- | :--- | :--- |
| **`ButtonPrimaryPill`** | `default`, `hover`, `focus-visible`, `active`, `disabled`, `loading` | `rounded-full`, `--gradient-pill-cta`, white `600` text, `min-h-[40px]`, inline spinner when `loading`. |
| **`ButtonSecondaryPill`** | `default`, `hover`, `focus-visible`, `active`, `disabled` | `rounded-full`, white fill, `1px solid #5C1FD0`, Ink text; hover transitions to `#F4F2FF`. |
| **`StudentDirectoryCard`** | `default`, `hover`, `focus-visible`, `loading` (skeleton) | White `rounded-2xl`, `40px` monogram, Name, `Buildemics Researcher` pill (if verified), Grade & School (hidden cleanly if `null`), 2-line `line-clamp-2` headline, max 3–4 Lavender skill pills + `+N`, and `↗` arrow turning Spark Purple on hover. |
| **`FeaturedResearcherCard`** | `default`, `hover`, `focus-visible` | Sits inside luminous gradient showcase band: `--glass-violet-card`, `1px solid --glass-border`, white monogram circle, Name, Grade + Subject, summary, and `--glass-violet-inset` `Research focus` sub-box. |
| **`SemanticSearchBar`** | `default`, `focus-visible`, `loading`, `error` | `h-12`, white `rounded-2xl`, leading search icon, clear `×` button when populated, subtle sparkle indicator while semantic scoring runs, 4 clickable example chips underneath. |
| **`ConsentToggleSwitch`** | `checked`, `unchecked`, `focus-visible`, `disabled`, `loading` | Accessible `role="switch"` (`aria-checked`), `44px × 24px` pill track (`#5C1FD0` when ON, `#CBD5E1` when OFF). |
| **`PrivacyFieldRow`** | `visible`, `hidden`, `focus-visible` | Standard text input paired with inline eye/eye-off switch controlling `showSchool` or `showEmail`. |
| **`ResumeDropzone`** | `empty`, `drag-over`, `uploading`, `populated`, `error` | Dashed `#BA8CEE` border over `#F4F2FF/60`; accepts `.pdf <= 5 MB`; displays filename + size + `Replace`/`×`. |
| **`StepperBar`** | `completed`, `active`, `upcoming` | 3-step horizontal bar (`1. Consent`, `2. Upload`, `3. Review & Publish`) reflecting real completion state. |
| **`ToastBanner`** | `success`, `warning`, `error` | Fixed bottom-right (desktop) / bottom-center above sticky bar (mobile), auto-dismisses after `4s`, `role="status"`. |

---

## 5. Accessibility (WCAG 2.1 AA)

* **Contrast Verification**:
  * Ink (`#252829`) on White (`#FFFFFF`): **14.8:1** (AAA).
  * Ink (`#252829`) on Chalk (`#F1F5F6`): **13.5:1** (AAA).
  * Muted Slate (`#5B6166`) on White (`#FFFFFF`): **6.2:1** (AA+).
  * Pure White (`#FFFFFF`) on Spark Purple (`#5C1FD0`): **7.5:1** (AAA).
  * Pure White (`#FFFFFF`) inside Featured Gradient Band: Inner cards use `--glass-violet-card` (`rgba(47, 26, 163, 0.28)`) over the gradient to guarantee `>= 4.6:1` contrast even near the lighter Lilac (`#BA8CEE`) top-left stop.
* **Keyboard & Focus**: All interactive cards wrap a semantic `<Link>`, switches use native `<button role="switch">`, and focus-visible rings render `outline: 2px solid #5C1FD0; outline-offset: 2px`.
* **Landmarks & Screen Readers**: Every page uses exactly one `<header>`, `<nav>`, `<main>`, and `<footer>`, single `<h1>`, and `aria-live="polite"` regions for filter result counts, AI extraction progress, and toast notifications.