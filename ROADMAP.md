# Roadmap — Camiicode.dev

Milestones are sequential. A milestone is closed only when every acceptance criterion is met, the
full quality gate in `AGENTS.md` passes, and the release is tagged (`vX.Y.Z`).

Versioning follows SemVer: `MAJOR` for a redesign that breaks the public structure, `MINOR` for a new
user-facing milestone, `PATCH` for fixes inside a closed milestone.

---

## 0.1.0 — Foundation & Hero (current)

**Status:** shipped, baseline tests retrofitted.

Scope already delivered:

- Astro 7 + React islands + Tailwind v4 architecture with hairline grid system.
- Hero section with interactive 3D star diamond (Three.js) that separates in Z on scroll.
- Black-and-white portrait floating in front of the diamond with pointer-driven depth.
- Custom magnetic cursor for fine pointers (view, expand, magnet states) and magnetic buttons.
- Dark/light theme switcher with pre-paint restoration and WCAG AA verified contrast.
- Bilingual CV downloader (ES/EN) with persisted language selection.
- Full-screen GSAP menu with focus management, inert background and reduced-motion support.

Acceptance criteria:

- [x] `pnpm astro check` reports 0 errors, warnings and hints.
- [x] Responsive from 390 px to desktop without horizontal overflow.
- [x] Cursor enhancements gated behind `(pointer: fine)` and reduced-motion.
- [x] Both CV PDFs resolve with HTTP 200.
- [x] Vitest + Playwright baseline suites cover the milestone behaviour.
- [ ] Repository pushed with atomic Conventional Commits.

**Tag:** `v0.1.0`

---

## 0.2.0 — Motion & navigation continuity

Scope:

- Astro View Transitions between the homepage and every internal route.
- Persistent header/cursor across navigations without re-initialisation flashes.
- Shared-element transition from project card to its detail page.
- Per-page reveal choreography that re-arms after client-side navigation.
- Scroll restoration for in-page anchors and browser back/forward.

Acceptance criteria:

- No flash of unstyled or wrong-theme content during any transition.
- Cursor and Lenis instances are never duplicated after navigation.
- E2E coverage for forward navigation, back navigation and anchor restoration.
- `prefers-reduced-motion` falls back to instant transitions.

**Tag:** `v0.2.0`

---

## 0.3.0 — Dedicated project pages

Scope:

- Dynamic route `/work/[slug]` driven by a typed Astro content collection.
- Case study template: context, role, stack, constraints, outcome, gallery and next project.
- Per-project metadata (title, description, canonical, Open Graph image) and `sitemap`.
- Cards on the homepage link to their case study with descriptive accessible names.
- 404 route for unknown slugs.

Acceptance criteria:

- Content collection schema validates at build time; a malformed entry fails `pnpm build`.
- Every featured project has a reachable page with unique `<title>` and description.
- Unit tests for slug generation, ordering and metadata integrity.
- E2E navigation from each card to its page and back.

**Tag:** `v0.3.0`

---

## 0.4.0 — `/about` horizontal museum timeline

Scope:

- Dedicated `/about` route with a pinned, horizontally scrolling timeline ("museum" walk).
- Vertical fallback (stacked, scroll-free layout) for touch/small screens and reduced motion.
- Milestone entries with year, role, summary and supporting visual.
- Keyboard-accessible navigation: arrow keys and skip control between timeline stops.

Acceptance criteria:

- Horizontal track is scroll-synced with GSAP ScrollTrigger and released cleanly on resize.
- No keyboard trap; every stop is reachable by Tab and readable by screen readers.
- 60 fps target on the reference mid-range laptop; no layout shift when pinning.
- E2E test for entering, traversing and exiting the timeline, plus the mobile fallback.

**Tag:** `v0.4.0`

---

## 0.5.0 — Contact & conversion

Scope:

- Contact form posting to Formspree endpoint `https://formspree.io/f/xqaeebjq`.
- Client-side validation, inline errors, honeypot spam field and rate-limit friendly UX.
- Accessible success and failure states announced via `aria-live`.
- `mailto:hola@camiicode.dev` kept as the no-JS fallback.

Acceptance criteria:

- Submissions succeed end to end and failures show a recoverable message.
- No form data logged to the console or persisted locally.
- E2E test with a mocked Formspree response for success, validation error and network failure.
- Form is fully usable by keyboard and without JavaScript (native POST fallback).

**Tag:** `v0.5.0`

---

## 0.6.0 — Deployment & release

Scope:

- Cloudflare Pages deployment wired to `master` with preview builds per pull request.
- Security and caching headers (`_headers`), immutable asset caching, no source maps in production.
- Performance budget: Lighthouse ≥ 95 performance, 100 accessibility, 100 best practices, 100 SEO
  on the homepage; LCP < 2.0 s on a throttled 4G profile.
- Custom domain `camiicode.dev` with HTTPS and canonical redirects.
- Release documentation: deployment runbook and rollback procedure.

Acceptance criteria:

- CI runs `astro check`, unit and E2E suites, and build on every push.
- Production deploy verified against the live URL (assets, fonts, 3D scene, both CVs).
- Accessibility re-audited on the deployed build, not only locally.
- Tag `v0.6.0` published alongside the release notes.

**Tag:** `v0.6.0`
