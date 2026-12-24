# Camiicode.dev — Development Roadmap

**Document:** `ROADMAP.md`  
**Project:** Camiicode.dev  
**Current release:** `v0.2.0`  
**Current baseline:** `milestone-0.2.0`  
**Primary branch:** `master`  
**Development branch:** `DEV`  
**Deployment:** Cloudflare Pages  
**Status:** Living document — continuously maintainable

---

# 1. Project Overview

Camiicode.dev is a personal professional portfolio, digital identity and knowledge platform for Camila Fernanda Torres Parra.

It is not intended to function exclusively as a traditional developer portfolio. The platform will combine professional presentation, product development, creative experimentation, technical writing and personal career storytelling.

## 1.1 Professional Positioning

**Primary positioning:**

AI Engineer & Web Full-Stack and Game Developer

**Complementary identity:**

- Product Builder
- Frontend Engineering
- AI-Augmented Development
- UX/UI & Digital Experience Design
- Creative Development

The platform must communicate the ability to conceptualize, architect, design, develop, test, deploy and evolve complete digital products.

## 1.2 Product Objectives

1. Present a compelling professional identity to recruiters, employers and potential collaborators.
2. Showcase 4–6 selected professional projects through detailed case studies.
3. Document personal and professional history through an interactive timeline.
4. Showcase experimental and continuously evolving projects through LAB.
5. Establish a technical blog and knowledge-sharing platform.
6. Present professional experience, education, skills and downloadable CVs.
7. Provide bilingual experiences in Spanish and English.
8. Deliver an immersive, highly interactive and visually distinctive experience.
9. Maintain strong accessibility, SEO, performance and maintainability standards.

## 1.3 Public Content Policy

The following projects are the initial candidates for the professional portfolio:

- TomaNote
- AV Seguros Real
- VERA
- Joyería Londres
- KAJJA

Note (2026-12-22): Spring Step was replaced by KAJJA in the initial Work selection. KAJJA also remains a LAB candidate; projects may appear in both contexts with consistent underlying facts.

The final selection and order may change after individual project reviews.

Experimental projects belong to LAB:

- TomaNote
- KAJJA
- Microcosm
- Ormma

Projects may appear in multiple contexts when their presentation serves different purposes, but their underlying content must remain consistent.

**Confidentiality and professional positioning restriction:**

Mixxy Studio must not appear in the public portfolio, project listings, LAB, biography, metadata, blog, downloadable CV or other publicly accessible content.

This restriction remains active until explicitly changed by the project owner.

---

# 2. Technology Stack

The existing stack is the baseline. New dependencies must be justified before implementation.

| Category          | Technology                              |
| ----------------- | --------------------------------------- |
| Framework         | Astro 7                                 |
| Build tooling     | Vite                                    |
| Language          | TypeScript                              |
| JavaScript        | Vanilla JavaScript                      |
| UI islands        | React                                   |
| Styling           | SCSS                                    |
| Utility styling   | Tailwind CSS v4                         |
| Unit testing      | Vitest                                  |
| E2E testing       | Playwright                              |
| 3D rendering      | Three.js                                |
| Animation         | GSAP                                    |
| Scroll animation  | GSAP ScrollTrigger                      |
| Smooth scrolling  | Lenis                                   |
| Hosting           | Cloudflare Pages                        |
| Web analytics     | Cloudflare Web Analytics                |
| Product analytics | Umami                                   |
| Version control   | GitHub                                  |
| CI/CD             | GitHub Actions / Cloudflare integration |

### Technology rules

- Astro remains the primary rendering framework.
- React Islands must be introduced only when client-side interactivity justifies their use.
- Vanilla JavaScript is preferred for lightweight interactions.
- SCSS and Tailwind must have clearly defined responsibilities to prevent duplicated styling systems.
- Three.js must be loaded only where necessary.
- GSAP timelines and plugins must have explicit lifecycle management.
- Lenis must never interfere with native browser scrolling, accessibility or navigation restoration.
- Additional dependencies require an evaluation of bundle size, maintenance, compatibility and actual value.

---

# 3. Git Workflow & Branching Strategy

All development must follow a controlled branch workflow.

## 3.1 Branch Structure

```text
master
  |
  └── DEV
        |
        ├── milestone-0.1.1_final-route-architecture
        |
        ├── milestone-0.1.2_shared-layouts-navigation
        |
        ├── milestone-0.1.3_astro-view-transitions
        |
        ├── milestone-0.1.4_language-persistence
        |
        ├── milestone-0.1.5_animation-lifecycle
        |
        ├── milestone-0.1.6_cloudflare-cicd
        |
        ├── milestone-0.1.7_dependency-vulnerability-audit
        |
        ├── milestone-0.1.8_fullscreen-menu-cursor-ux
        |
        ├── milestone-0.1.9_unified-custom-cursor-links
        |
        ├── milestone-0.1.10_english-copy-consistency
        |
        ├── milestone-0.1.11_system-theme-preference
        |
        ├── milestone-0.1.12_github-labels-taxonomy
        |
        ├── milestone-0.1.13_minimalist-header-menu-exclusivity
        |
        └── milestone-0.1.14_hero-positioning-headline
```

This example represents the development cycle for release `v0.2.0`.

## 3.2 Development Rules

1. `master` represents the latest approved production release.
2. `DEV` represents the integration branch for the next release.
3. Every development task must have its own branch.
4. Every task branch must originate from the latest `DEV`.
5. Tasks must be documented through GitHub Issues.
6. The development agent must create commits using Conventional Commits.
7. The agent must create a Pull Request targeting `DEV`.
8. The agent must provide a technical summary, tests and acceptance criteria in the PR.
9. Camila is the only person authorized to approve Pull Requests.
10. The agent must never approve its own Pull Requests or bypass branch protection.
11. Merging a task PR into `DEV` requires manual approval from Camila through GitHub.
12. Subsequent tasks must branch from the updated `DEV`, including changes from previously merged tasks.
13. Once every task belonging to a release is complete, a release Pull Request must be created from `DEV` into `master`.
14. Production releases require Camila's explicit approval.

### Important

The agent may create commits, push branches, open Issues, create Pull Requests, review code, inspect GitHub Actions, investigate vulnerabilities and report security findings.

The agent may not:

- Approve its own PRs.
- Merge PRs without explicit authorization.
- Modify branch protection to bypass approval requirements.
- Push directly to `master`.
- Push directly to `DEV` for ordinary feature development.
- Create a production release without the owner's authorization.

## 3.3 Task Branch Naming Convention

```text
milestone-{TASK_ID}_{short-description}
```

Examples:

```text
milestone-0.1.1_final-route-architecture
milestone-0.1.2_shared-layouts-navigation
milestone-0.2.1_work-content-collection
milestone-0.3.1_professional-timeline-data
milestone-0.5.1_blog-content-system
```

Use lowercase kebab-case for descriptions.

## 3.4 Commit Convention

Follow Conventional Commits.

Examples:

```text
feat(routing): define final route architecture

feat(navigation): implement shared layouts

fix(theme): prevent incorrect theme flash

test(navigation): cover browser history restoration

refactor(animation): centralize GSAP lifecycle

docs(roadmap): update milestone acceptance criteria
```

## 3.5 Versioning Strategy

Use Semantic Versioning:

- `MAJOR`: public architecture or experience redesign with breaking structural changes.
- `MINOR`: completed user-facing development milestone.
- `PATCH`: corrections and maintenance within a released milestone.

Examples:

```text
0.1.0
0.2.0
0.3.0
0.4.0
...
1.0.0
```

**Task identifiers are not release tags.**

For example, `milestone-0.1.1` is a development task belonging to the work required to reach `v0.2.0`. It does not represent an independently released version.

Only completed release milestones receive version tags.

---

# 4. Standard Task Lifecycle

Every task must follow this lifecycle.

```text
ROADMAP
   |
   v
GitHub Issue
   |
   v
Technical Analysis
   |
   v
Test Design
   |
   v
Implementation Branch
   |
   v
Development & Tests
   |
   v
Local Quality Gate
   |
   v
Pull Request -> DEV
   |
   v
Manual Review & Approval
   |
   v
Merge into DEV
   |
   v
Next Task
```

## 4.1 Before Implementation

The agent must:

1. Read `AGENTS.md`.
2. Read the applicable section of `ROADMAP.md`.
3. Inspect the current repository state.
4. Inspect existing implementations and dependencies.
5. Identify affected files, components and modules.
6. Identify potential regressions and dependencies.
7. Create or update the corresponding GitHub Issue.
8. Define the tests that must exist before implementation.
9. Create the task branch from the latest `DEV`.

No implementation should begin until the task scope and acceptance criteria are understood.

## 4.2 Test-First Development

Tests must be designed before implementing the feature.

Where practical:

1. Write failing tests for the expected behavior.
2. Implement the smallest solution that satisfies them.
3. Run unit and integration tests.
4. Run relevant Playwright scenarios.
5. Run the full quality gate.
6. Document the results in the PR.

Existing functionality must be covered before modifying critical systems.

## 4.3 Pull Request Requirements

Every PR must include:

- Task ID.
- Related GitHub Issue.
- Description of the implementation.
- Scope of changes.
- Affected technologies and modules.
- Tests created or modified.
- Commands executed.
- Test results.
- Screenshots or recordings for visual changes.
- Accessibility considerations.
- Performance considerations.
- Known limitations.
- Acceptance criteria checklist.

## 4.4 Milestone Completion

A release milestone is complete only when:

- All associated tasks are merged into `DEV`.
- Every acceptance criterion is satisfied.
- The full quality gate passes.
- No unresolved blocking regression remains.
- Security and dependency checks are reviewed.
- The production build succeeds.
- Camila approves the release PR from `DEV` to `master`.
- Release notes and version tag are published.

---

# 5. Development Roadmap

## v0.1.0 — Foundation & Hero

**Status:** Shipped — current public MVP.

Existing functionality:

- Astro 7, Vite and React Islands architecture.
- Tailwind CSS v4 and hairline grid system.
- Interactive 3D star diamond.
- Scroll-driven 3D separation.
- Portrait with pointer-driven depth.
- Custom magnetic cursor.
- Magnetic buttons.
- Dark/light theme foundation.
- Bilingual CV downloads.
- Full-screen GSAP navigation.
- Baseline Vitest and Playwright coverage.

The following maintenance items must be verified:

- Repository synchronization.
- Atomic Conventional Commits.
- Release tag existence.
- Production build reproducibility.
- Existing public content restrictions.

The milestone is the starting baseline and must not be unnecessarily rebuilt.

---

# v0.2.0 — Product Architecture & Navigation

**Objective:** Establish the definitive application architecture before introducing the remaining sections.

**Status:** Shipped.

### milestone-0.1.1 — Final Route Architecture

**Branch:** `milestone-0.1.1_final-route-architecture`

**Description:**

Define and implement the definitive public route structure.

Initial routes:

```text
/
├── /work
│   └── /work/[slug]
├── /lab
│   └── /lab/[slug]
├── /about
├── /resume
├── /blog
│   └── /blog/[slug]
├── /contact
└── /404
```

Language-specific routes will be established through the internationalization architecture.

**Affected stack:** Astro, TypeScript, Vite, Astro routing.

**Test-first requirements:**

- Route resolution tests.
- Unknown route handling.
- Dynamic slug resolution.
- Internal route consistency.

**Acceptance criteria:**

- All planned routes are documented.
- Route naming is consistent.
- Dynamic routes resolve correctly.
- No conflicting or duplicate routes exist.
- Unknown routes render the custom 404 page.
- Existing MVP functionality remains operational.

### milestone-0.1.2 — Shared Layouts & Global Navigation

**Branch:** `milestone-0.1.2_shared-layouts-navigation`

**Description:**

Create reusable layouts and global navigation components.

Note (2026-12-22): the inline header navigation introduced here was superseded by `milestone-0.1.13 — Minimalist Header & Full-Screen Menu Exclusivity`; primary navigation now lives exclusively in `Menu.astro` and `Footer.astro`.

Scope:

- Main application layout.
- Shared header.
- Global navigation.
- Full-screen navigation menu.
- Footer.
- Shared page containers.
- Navigation active states.
- Mobile navigation.
- Keyboard interaction and focus management.

**Affected stack:** Astro, React Islands, TypeScript, SCSS, Tailwind.

**Test-first requirements:**

- Navigation component tests.
- Keyboard accessibility tests.
- Active route tests.
- Responsive navigation E2E tests.

**Acceptance criteria:**

- All public routes use consistent shared layouts.
- Navigation works on desktop and mobile.
- Active navigation states are accurate.
- Focus is managed correctly.
- Navigation remains usable without pointer interaction.
- No duplicated layout implementations.

### milestone-0.1.3 — Astro View Transitions

**Branch:** `milestone-0.1.3_astro-view-transitions`

**Description:**

Implement navigation transitions between internal pages.

Scope:

- Astro View Transitions.
- Page transition choreography.
- Shared-element transitions.
- Project card to case-study transitions.
- Browser history navigation.
- Back/forward restoration.
- Scroll restoration.
- Navigation loading states.

**Affected stack:** Astro, View Transitions API, TypeScript, CSS, GSAP where justified.

**Test-first requirements:**

- Forward navigation E2E.
- Back/forward E2E.
- Scroll restoration tests.
- Shared-element transition tests.
- Reduced-motion tests.

**Acceptance criteria:**

- No incorrect theme or unstyled-content flashes.
- Internal navigation works without full-page visual interruptions.
- Browser history behaves correctly.
- Scroll positions are restored appropriately.
- Transitions degrade gracefully when unsupported.
- Reduced-motion preferences are respected.

### milestone-0.1.4 — Language Preference Persistence

**Branch:** `milestone-0.1.4_language-persistence`

**Description:**

Persist the visitor's language preference so it survives navigation and later visits.

Theme was originally paired with this task. It is now tracked as `milestone-0.1.11 — System Theme Preference`, because the three-way Light / Dark / System model carries its own scope, risks and tests. The language behaviour itself is completed by the single-route architecture in `v0.8.0`; this task only establishes the persistence layer that architecture builds on. See `ROADMAP.md` § 8.4.

Scope:

- Language preference storage.
- Consistent preference behavior between routes.
- Language-aware navigation.
- Restoration before visual rendering where possible.

**Affected stack:** Astro, TypeScript, Vanilla JS, SCSS.

**Test-first requirements:**

- Language persistence tests.
- Navigation consistency tests.
- First-render restoration tests.

**Acceptance criteria:**

- Language selection persists between visits.
- All routes respect the stored preference when `v0.8.0` ships.
- No hydration or navigation inconsistencies.
- Theme behaviour is out of scope and covered by `milestone-0.1.11`.

### milestone-0.1.5 — Centralized Animation Lifecycle

**Branch:** `milestone-0.1.5_animation-lifecycle`

**Description:**

Establish centralized lifecycle management for animation-related libraries.

Scope:

- GSAP initialization.
- ScrollTrigger initialization.
- Lenis initialization.
- Custom cursor lifecycle.
- Navigation lifecycle integration.
- Astro client navigation events.
- Component cleanup.
- Resize handling.
- Prevention of duplicated animation instances.

**Affected stack:** GSAP, ScrollTrigger, Lenis, Vanilla JS, TypeScript, Astro.

**Test-first requirements:**

- Initialization tests.
- Cleanup tests.
- Repeated navigation tests.
- Resize lifecycle tests.
- Duplicate instance detection.
- Reduced-motion behavior.

**Acceptance criteria:**

- No duplicated Lenis instances.
- No duplicated ScrollTrigger instances.
- No duplicated cursor listeners.
- Every component cleans up its resources.
- Animations reinitialize correctly after navigation.
- No memory leaks from repeated route transitions.

### milestone-0.1.6 — Cloudflare Pages CI/CD

**Branch:** `milestone-0.1.6_cloudflare-cicd`

**Description:**

Establish reliable deployment and integration workflows.

Scope:

- Cloudflare Pages production deployment.
- Preview deployments.
- GitHub Actions integration.
- Build validation.
- Automated testing.
- Environment configuration.
- Deployment documentation.
- Rollback procedure.
- Production branch restrictions.

**Affected stack:** Cloudflare Pages, GitHub Actions, pnpm, Astro, Playwright.

**Test-first requirements:**

- Build pipeline validation.
- Deployment configuration checks.
- Preview deployment verification.
- Environment variable validation.

**Acceptance criteria:**

- `DEV` generates preview deployments.
- Approved production releases deploy from `master`.
- CI validates code before integration.
- Failed builds cannot be treated as successful releases.
- Rollback procedure is documented and tested.
- No secrets are committed to the repository.

### milestone-0.1.7 — Dependency Vulnerability Audit & Remediation

**Branch:** `milestone-0.1.7_dependency-vulnerability-audit`

**Description:**

Establish an evidence-based security baseline for the current dependency tree and remediate every non-breaking finding.

Scope:

- GitHub security advisories and Dependabot alerts.
- `pnpm audit`, including the production-only view.
- Severity and dependency-path triage (direct versus transitive).
- Compatibility review and bundle impact of each candidate upgrade.
- Non-breaking patch and minor upgrades.
- Documented mitigation for deferred findings.
- Full quality gate re-run.

**Affected stack:** pnpm, `package.json`, `pnpm-lock.yaml`, GitHub Security, Cloudflare Pages, Vitest, Playwright.

**Test-first requirements:**

- Baseline audit recorded before any change.
- Vulnerability regression test for the identifiers under remediation.
- Existing suites green at every step.
- Post-remediation audit assertion for critical and high findings.

**Acceptance criteria:**

- No open critical or high severity finding remains unaddressed.
- Every finding has a recorded severity, dependency path and decision.
- Every deferred finding has a documented mitigation and a follow-up proposal.
- No major upgrade without owner approval.
- No overrides or advisory suppression used to hide a finding.
- No repository security setting modified.
- The lockfile diff contains no unrelated churn.
- Full quality gate passes.

### milestone-0.1.8 — Full-Screen Menu Cursor UX

**Branch:** `milestone-0.1.8_fullscreen-menu-cursor-ux`

**Description:**

Remove the magnetic attraction applied to entries inside the full-screen menu so hovering an entry stays precise, while the menu keeps its current interaction quality.

The custom cursor currently pulls its ring 55% of the way towards the centre of any `a[href]`, `button` or `[data-magnetic]` element, which separates the ring from the pointer across the full-width menu rows.

Scope:

- A precise cursor state for menu entries.
- An explicit decision for the overlay chrome (theme toggle, social icons).
- A documented opt-out mechanism for future components.
- Preserved fine-pointer, touch and reduced-motion fallbacks.

**Affected stack:** Vanilla TypeScript, GSAP, Astro, Playwright.

**Test-first requirements:**

- Unit tests for the element-to-state resolution.
- Unit tests for the magnetic opt-out selector.
- E2E pointer-to-ring distance assertion over a menu entry.
- Regression of the menu, navigation and theme suites.

**Acceptance criteria:**

- Menu entries no longer pull the cursor ring.
- The cursor stays visible and correctly sized over entries.
- Compact controls outside the menu keep their magnetic behaviour.
- Touch and reduced-motion fallbacks unchanged.
- No duplicate pointer listeners.
- Keyboard navigation and active states unaffected.
- Full quality gate passes.

### milestone-0.1.9 — Unified Custom Cursor Across Links

**Branch:** `milestone-0.1.9_unified-custom-cursor-links`

**Description:**

Make the dynamic custom cursor consistent across the interface: every interactive element runs under the custom cursor on supported fine-pointer devices, with no native pointer leaking over it and with the documented fallbacks preserved.

The current reset only covers `a` and `button`, while several interactive surfaces rely on classes or data attributes and four rules still set `cursor: pointer`.

Scope:

- Audit of every interactive element and its cursor source.
- One authoritative interactive selector list shared by CSS and the cursor script.
- Extension of the `cursor: none` reset.
- Re-scoping of conflicting `cursor: pointer` declarations.
- Verification on every public route, the overlay and the footer.

**Affected stack:** CSS, Vanilla TypeScript, GSAP, Astro, Playwright.

**Test-first requirements:**

- Unit test for the shared selector helper.
- Unit test for the fallback path with a coarse pointer and reduced motion.
- E2E computed-cursor assertions per interactive element kind.
- E2E assertions for the fallback cursor.
- Regression across every public route.

**Acceptance criteria:**

- No interactive element shows the native pointer while the custom cursor is active.
- The custom cursor appears on every interactive element on every route.
- Touch and reduced-motion visitors keep the native cursor.
- No form control is left without a visible caret.
- Focus styles, hover states and accessible names unchanged.
- No duplicate listeners or cursor roots.
- Full quality gate passes.

### milestone-0.1.10 — English Copy Consistency

**Branch:** `milestone-0.1.10_english-copy-consistency`

**Description:**

Unify every visible string into English as the temporary pre-i18n baseline, removing the mixed Spanish and English copy that currently shares the same screens.

`v0.8.0` later makes Spanish the default language of the single-route architecture, with English available through the toggle; this task produces the consistent English baseline that the dictionaries are extracted from.

Scope:

- Page copy, navigation and menu labels, footer, headings, eyebrows and placeholders.
- Accessible names, `alt` text and skip link.
- Titles and descriptions for every route.
- The document `lang` attribute.
- Consistent terminology across routes.

**Affected stack:** Astro, TypeScript, `src/lib` display strings, Vitest, Playwright.

**Test-first requirements:**

- Copy audit test failing on a maintained list of Spanish markers.
- Assertion that the document language is `en`.
- Extended prohibited-string scan.
- E2E assertions of the English labels per route.
- Regression with only the expected strings updated.

**Acceptance criteria:**

- No Spanish UI copy in markup, metadata or accessible names.
- `<html lang="en">` on every route.
- Terms are consistent across routes.
- No factual claim added, removed or strengthened.
- The CV selector still offers both files.
- The prohibited brand string remains absent.
- Full quality gate passes.

### milestone-0.1.11 — System Theme Preference

**Branch:** `milestone-0.1.11_system-theme-preference`

**Description:**

Give the visitor three theme modes — Light, Dark and System — where System follows the operating system and reacts to live changes, restoring the correct palette before first paint.

This expands the theme scope of `milestone-0.1.4`, which is narrowed to language persistence because language behaviour moves to the single-route architecture in `v0.8.0`.

Scope:

- Three-value preference: `light`, `dark`, `system`.
- `prefers-color-scheme` resolution with a live change listener.
- Pre-paint restoration without flash.
- Persistence with migration of existing `light` / `dark` values.
- Keyboard-operable, state-exposing control.
- Listener detach and duplicate prevention.
- English copy for the new control.

**Affected stack:** Astro, TypeScript, Vanilla JS, CSS custom properties, Playwright.

**Test-first requirements:**

- Preference resolution tests for the three values.
- Storage round-trip and legacy migration tests.
- Listener attach and detach tests.
- Pre-paint and runtime resolution equivalence test.
- Flash-free first paint E2E, live OS change E2E and persistence E2E.
- Keyboard and state exposure E2E.

**Acceptance criteria:**

- Three modes exist and System follows the OS live.
- The preference persists across reloads and routes.
- No flash of the wrong palette on load or navigation.
- Stored `light` / `dark` values keep working; unknown values fall back to System.
- The control is keyboard operable and exposes its selected state.
- No duplicate media query listeners accumulate.
- Full quality gate passes.

**Release target:** `v0.2.0`

### milestone-0.1.12 — GitHub Labels Taxonomy & Repository Hygiene

**Branch:** `milestone-0.1.12_github-labels-taxonomy`

**Description:**

Replace the ad-hoc label set inherited from GitHub's defaults with one documented taxonomy that every future Issue and Pull Request uses, so the repository backlog stays filterable as it grows past the `v0.2.0` milestones.

The repository currently mixes unfiltered GitHub default labels (`bug`, `duplicate`, `good first issue`, `help wanted`, `invalid`, `question`, `wontfix`), bot labels (`dependencies`, `javascript`) and three handwritten ones (`accessibility`, `documentation`, `enhancement`). The open milestone Issues are classified only as `bug` or `enhancement`, which does not distinguish their area, priority or release, and `ROADMAP.md` §7 `GitHub Issue Management` still describes a flat label list.

Scope:

- Audit of the existing labels through `gh label list`.
- Removal or renaming of obsolete, redundant and unused default labels.
- A structured, colour-coded taxonomy with `type:*`, `area:*`, `priority:*`, `status:*` and `release:*` prefixes.
- Label creation and edits through `gh label create` and `gh label edit`.
- Application of the taxonomy to the open Issues and to future Pull Requests.
- Label usage conventions documented in `AGENTS.md` §7.
- The `ROADMAP.md` §7 label list aligned with the taxonomy.

Initial taxonomy, subject to owner approval before implementation:

| Prefix      | Allowed values                                                                                    | Purpose                      |
| ----------- | ------------------------------------------------------------------------------------------------- | ---------------------------- |
| `type:`     | `feature`, `bug`, `refactor`, `docs`, `test`, `ci`, `security`, `performance`, `a11y`, `chore`     | Nature of the work           |
| `area:`     | `routing`, `navigation`, `animation`, `theme`, `i18n`, `content`, `seo`, `ci-cd`, `build`, `repo`  | Module or subsystem touched |
| `priority:` | `critical`, `high`, `medium`, `low`                                                               | Ordering against the roadmap |
| `status:`   | `blocked`, `in-progress`, `in-review`, `awaiting-owner`                                           | Current workflow state       |
| `release:`  | `v0.2.0`, `v0.3.0`, and every later release target                                                | Release a task belongs to    |

**Affected stack:** GitHub CLI (`gh`), GitHub Issues and Pull Requests, `AGENTS.md`, `ROADMAP.md`, Vitest.

**Test-first requirements:**

- A test that fails while `AGENTS.md` still documents the flat label list.
- A test asserting that `AGENTS.md` names the canonical `type:`, `area:`, `priority:`, `status:` and `release:` prefixes.
- An offline validation of the expected taxonomy manifest against `gh label list --json name` where the CLI is available, and against the committed manifest otherwise.
- A duplicate and uncategorized label check.
- The existing unit, E2E and build suites green after the change.

**Acceptance criteria:**

- The label taxonomy is defined, documented and applied.
- `AGENTS.md` §7 documents the prefixes, their allowed values and the rule that every Issue carries one `type:` and one `area:` label.
- `ROADMAP.md` §7 no longer contradicts the taxonomy.
- Every open Issue carries at least one `type:`, one `area:`, one `priority:` and one `release:` label.
- A validation test fails when a label outside the taxonomy or a duplicate label is introduced.
- Obsolete default labels are removed or explicitly justified as retained.
- No repository permission, branch protection rule, ruleset or secret is modified.
- No source code outside the documentation and label configuration is changed.
- Full quality gate passes.

**Release target:** `v0.2.0`

### milestone-0.1.13 — Minimalist Header & Full-Screen Menu Exclusivity

**Branch:** `milestone-0.1.13_minimalist-header-menu-exclusivity`

**Description:**

Remove the inline desktop navigation list added to `Header.astro` during `milestone-0.1.2` so primary navigation links appear exclusively in two places: the Full-Screen Navigation Menu (`Menu.astro`, triggered through the header menu button) and the Footer (`Footer.astro`).

`Header.astro` currently renders three children inside `.site-header__inner`: the brand link, a `<nav class="site-nav" data-primary-nav>` listing all seven `NAV_ITEMS` with `aria-current` links, and the `data-menu-toggle` button. Because `Menu.astro` repeats the same seven entries, opening the overlay shows two copies of every navigation label, and the header list competes with the overlay instead of leaving the minimalist editorial bar the site is built around. This task restores that bar — brand wordmark on the left, menu trigger on the right — across mobile, tablet and desktop.

**Scope:**

- Remove the inline `<nav>` link list from `Header.astro` across all breakpoints (mobile, tablet and desktop).
- Keep primary site navigation exclusively inside `Menu.astro` (full-screen overlay) and `Footer.astro`.
- Preserve the accessible skip-to-content link, landmark structure, active route indicators (`aria-current="page"`), keyboard navigation, and focus restoration between the header menu trigger and the full-screen overlay.
- Remove header-only styling that becomes dead once the inline list and its breakpoint visibility rules are gone.

**Affected stack:** Astro, TypeScript, Vanilla JS, SCSS, Tailwind CSS v4, Vitest, Playwright.

**Test-first requirements:**

- Unit and E2E assertions verifying that `Header` renders only the brand link and the menu toggle button, with zero inline primary route links at `390x844`, `768x1024` and `1440x900`.
- E2E assertions verifying that all seven canonical routes remain reachable through both `Menu` and `Footer`, with accurate `aria-current="page"` active states and full keyboard operability.
- Regression of the existing navigation, menu and route suites.

**Acceptance criteria:**

- `Header.astro` renders no inline primary navigation list at any breakpoint.
- Every canonical route remains reachable from `Menu.astro` and `Footer.astro`.
- Opening the full-screen overlay never shows two copies of the navigation labels.
- Skip link, landmark structure, keyboard navigation and focus restoration keep working.
- `aria-current="page"` stays accurate on the active route in both the menu and the footer.
- No horizontal overflow or layout shift at `390x844`, `768x1024` or `1440x900`.
- New CSS is mobile-first (`min-width` breakpoints only; no `max-width` breakpoints).
- The prohibited brand string "Mixxy Studio" is not introduced.
- No route is added, removed or renamed, and no copy or factual claim changes.
- Full quality gate passes.

**Release target:** `v0.2.0`

### milestone-0.1.14 — Hero Positioning Headline Update

**Branch:** `milestone-0.1.14_hero-positioning-headline`

**Description:**

Update the Hero primary role/positioning headline from "Creative Web Developer" to "AI Engineer & Full Stack Developer" so the first impression matches the professional positioning.

**Scope:**

- Replace the Hero headline copy in `src/components/astro/Hero.astro`.
- Keep responsive typography, accessibility, and mobile-first CSS intact.
- No other copy or metadata changes.

**Affected stack:** Astro, Vitest, Playwright.

**Test-first requirements:**

- Unit and E2E assertions verifying the new headline.
- Zero occurrences of the retired headline.
- Regression of homepage and prohibited brand string tests.

**Acceptance criteria:**

- Hero primary role/positioning copy displays "AI Engineer & Full Stack Developer".
- Zero occurrences of "Creative Web Developer" in rendered public pages or source UI copy.
- Existing metadata, accessibility landmarks, responsive layout at `390x844` and `1440x900`, and prohibited brand string exclusions remain intact.
- Full quality gate passes.

**Release target:** `v0.2.0`

---

# v0.3.0 — Work & Professional Case Studies

**Objective:** Transform the project showcase into a complete professional portfolio.

**Status:** Planned.

### milestone-0.2.1 — Project Content Collection

**Branch:** `milestone-0.2.1_work-content-collection`

Create a typed Astro content collection for professional projects.

Data model should support:

- Title and slug.
- Description.
- Project category.
- Publication date.
- Role and responsibilities.
- Technologies.
- Project duration, where known.
- Client or ownership information.
- Cover image.
- Gallery.
- External links.
- Repository links, when public.
- Featured status.
- Language variants.
- SEO metadata.

**Tests first:**

- Schema validation.
- Required fields.
- Invalid entry rejection.
- Slug integrity.
- Featured ordering.

**Acceptance criteria:**

- All project entries validate during build.
- Missing required data causes build failure.
- Project metadata is typed.
- Content is independent of presentation.

### milestone-0.2.2 — Work Listing & Featured Projects

**Branch:** `milestone-0.2.2_work-listing-featured`

Implement:

- `/work`.
- Featured project sections.
- Project cards.
- Project categories.
- Filtering, if justified by the number of projects.
- Responsive project layouts.
- Hover and focus states.

**Tests first:**

- Project ordering.
- Featured project filtering.
- Category behavior.
- Card navigation.
- Responsive E2E.

**Acceptance criteria:**

- All approved projects are discoverable.
- Featured projects display correctly.
- Project cards have descriptive accessible names.
- No broken project links.
- No unverified performance or business claims.

### milestone-0.2.3 — Dynamic Case Study Pages

**Branch:** `milestone-0.2.3_project-case-studies`

Implement `/work/[slug]`.

Each case study should support:

1. Project introduction.
2. Context and problem.
3. Objectives.
4. My role.
5. Responsibilities.
6. Architecture and implementation.
7. Technologies.
8. Design decisions.
9. Challenges and solutions.
10. Results and outcomes.
11. Image gallery.
12. External links.
13. Next and previous projects.

**Tests first:**

- Dynamic route generation.
- Content validation.
- Navigation.
- Metadata uniqueness.
- Gallery accessibility.

**Acceptance criteria:**

- Every approved featured project has a dedicated page.
- Pages are generated from typed content.
- All metadata is unique.
- Gallery interactions are accessible.
- Project navigation works correctly.

### milestone-0.2.4 — Work SEO & 404 Experience

**Branch:** `milestone-0.2.4_work-seo-404`

Implement:

- Project-specific titles and descriptions.
- Canonical URLs.
- Open Graph metadata.
- Social sharing images.
- Structured data where appropriate.
- Custom 404 experience.
- Sitemap integration.

**Tests first:**

- Metadata integrity.
- Canonical URL validation.
- Sitemap inclusion.
- Invalid slug handling.

**Acceptance criteria:**

- All public project pages have valid metadata.
- Unknown projects return appropriate 404 responses.
- Sitemap contains valid public URLs.
- No duplicate canonical URLs.

**Release target:** `v0.3.0`

### milestone-0.2.5 — Homepage Below-the-Fold Redesign

**Branch:** `milestone-0.2.5_homepage-below-fold-redesign`

Redesign everything below the first `<section>` (3D Hero) of the homepage using
`temp-index.html` as the visual reference, adapted to Camiicode.dev's native
design tokens. Preserve the 3D Hero 100% intact.

Scope:

- About museum timeline, featured work carousel + case list, LAB specimens,
  bento notes and mask reveal.
- Project cards read from `getPublishedWorkProjects()` /
  `getFeaturedWorkProjects()` with valid `/work/<slug>` links.
- Mobile-first CSS (`min-width` only), English-only copy, BaseLayout (no
  duplicate navbar).
- Interactive behaviors registered in AnimationLifecycle with teardown.
- `temp-index.html` deleted once implemented.

**Acceptance criteria:**

- First Hero section remains untouched.
- Below-fold sections render the new architecture with native tokens.
- Project links use real published slugs; no fabricated projects/metrics.
- Zero `max-width` media queries; zero "Mixxy Studio".
- Full quality gate passes.

**Release target:** `v0.3.0`

---

# v0.4.0 — About, Professional Journey & Resume

**Objective:** Present the story behind Camila's professional development.

**Status:** Planned.

### milestone-0.3.1 — Professional History Data Model

**Branch:** `milestone-0.3.1_professional-history-data`

Create structured content for:

- Employment history.
- First professional experiences.
- Roles and responsibilities.
- Professional achievements.
- Important career transitions.
- Education.
- Courses.
- Certifications.
- Skills.

Historical dates and descriptions must be verified before publication.

**Tests first:**

- Schema validation.
- Chronological ordering.
- Missing field validation.
- Content consistency.

**Acceptance criteria:**

- Professional history is stored independently of presentation.
- Entries have consistent date formats.
- Education and employment are distinct categories.
- Unverified information is not published as fact.

### milestone-0.3.2 — Interactive Museum Timeline

**Branch:** `milestone-0.3.2_horizontal-museum-timeline`

Create an immersive professional timeline.

**Creative direction:**

A horizontal museum-like journey through professional life, beginning with the first employment experience at age 14.

Scope:

- Pinned horizontal timeline.
- Scroll-driven horizontal movement.
- GSAP ScrollTrigger.
- Visual milestone transitions.
- Historical imagery.
- Contextual typography.
- Interactive milestone navigation.
- Progress indicator.
- Keyboard navigation.
- Mobile fallback.

**Tests first:**

- Timeline data ordering.
- Horizontal navigation.
- Keyboard accessibility.
- Scroll progression.
- Resize cleanup.
- Mobile fallback.
- Reduced-motion behavior.

**Acceptance criteria:**

- Desktop experience supports horizontal progression.
- Every milestone is keyboard-accessible.
- Screen readers receive meaningful chronological content.
- Mobile users receive a usable alternative.
- No keyboard traps.
- No excessive layout shifts.
- The timeline releases pinned scrolling correctly.

### milestone-0.3.3 — About Page & Professional Narrative

**Branch:** `milestone-0.3.3_about-professional-narrative`

Implement `/about`.

Scope:

- Personal introduction.
- Professional philosophy.
- Product Builder identity.
- Engineering approach.
- AI-assisted development philosophy.
- Design and product thinking.
- Professional journey.
- Links to Work and Resume.

**Tests first:**

- Content validation.
- Navigation.
- Responsive behavior.
- Accessibility.

**Acceptance criteria:**

- About page communicates the professional identity consistently.
- Narrative does not contain unsupported claims.
- Internal navigation is complete.
- Page works in both themes.

### milestone-0.3.4 — Resume & Experience Page

**Branch:** `milestone-0.3.4_resume-experience-page`

Implement `/resume`.

Scope:

- Professional summary.
- Work experience.
- Technical skills.
- Education.
- Courses and certifications.
- Languages.
- Downloadable CV in Spanish.
- Downloadable CV in English.
- Optional print-friendly presentation.

**Tests first:**

- CV HTTP response tests.
- Download integrity.
- Metadata validation.
- Resume content consistency.

**Acceptance criteria:**

- Both CV versions are downloadable.
- Resume data is consistent with About.
- Professional history is chronologically organized.
- Print layout is readable.
- No private or confidential information is exposed.

**Release target:** `v0.4.0`

---

# v0.5.0 — LAB & Experimental Development

**Objective:** Create a dedicated space for projects in continuous development.

**Status:** Planned.

### milestone-0.4.1 — LAB Content Architecture

**Branch:** `milestone-0.4.1_lab-content-architecture`

Create a typed collection for experimental projects.

Required data:

- Project name.
- Slug.
- Description.
- Category.
- Status.
- Technologies.
- Creation date.
- Last updated.
- Cover image.
- Project links.
- Development notes.
- Visibility.

Supported statuses:

- Exploring.
- Building.
- Testing.
- Paused.
- Released.
- Archived.

**Tests first:**

- Schema validation.
- Status validation.
- Ordering.
- Visibility rules.

**Acceptance criteria:**

- LAB projects are managed through structured content.
- Status values are validated.
- Private or unpublished experiments remain inaccessible.
- Sorting and filtering are deterministic.

### milestone-0.4.2 — LAB Listing & Interactive Exploration

**Branch:** `milestone-0.4.2_lab-listing-exploration`

Implement `/lab`.

Scope:

- Experimental project gallery.
- Status indicators.
- Category filtering.
- Interactive project cards.
- Visual exploration.
- Project counters where accurate.
- Responsive layouts.

**Tests first:**

- Status filtering.
- Category filtering.
- Navigation.
- Responsive behavior.

**Acceptance criteria:**

- Projects are displayed according to their current status.
- Filtering is functional.
- Every published project has a valid detail route.
- No placeholder or unapproved projects are publicly exposed.

### milestone-0.4.3 — LAB Detail Pages & Devlogs

**Branch:** `milestone-0.4.3_lab-details-devlogs`

Implement `/lab/[slug]`.

Scope:

- Project concept.
- Development objectives.
- Technical decisions.
- Architecture.
- Progress history.
- Development logs.
- Screenshots.
- Demos.
- Future plans.

**Tests first:**

- Dynamic route validation.
- Devlog ordering.
- Content rendering.
- Metadata.
- Navigation.

**Acceptance criteria:**

- Every published LAB project has a dedicated page.
- Devlogs are chronologically ordered.
- Content supports Markdown or MDX where appropriate.
- Project status is consistent between listing and detail page.

**Release target:** `v0.5.0`

---

# v0.6.0 — Blog & Knowledge Hub

**Objective:** Transform Camiicode.dev into a technical publishing platform.

**Status:** Planned.

### milestone-0.5.1 — Blog Content System

**Branch:** `milestone-0.5.1_blog-content-system`

Create a dedicated blog content collection.

Support:

- Markdown and MDX.
- Title.
- Slug.
- Excerpt.
- Cover image.
- Author.
- Publication date.
- Updated date.
- Categories.
- Tags.
- Language.
- Draft status.
- SEO metadata.

**Tests first:**

- Content schema validation.
- Markdown rendering.
- Draft exclusion.
- Slug validation.
- Metadata integrity.

**Acceptance criteria:**

- Blog content is independent of page components.
- Invalid articles fail build validation.
- Drafts are not publicly exposed.
- Markdown content renders consistently.

### milestone-0.5.2 — Blog Index & Discovery

**Branch:** `milestone-0.5.2_blog-index-discovery`

Implement `/blog`.

Scope:

- Featured article.
- Article listing.
- Categories.
- Tags.
- Search.
- Sorting.
- Pagination or progressive loading when necessary.
- Reading time.
- Responsive layouts.

**Tests first:**

- Search behavior.
- Category filtering.
- Tag filtering.
- Pagination.
- Article ordering.

**Acceptance criteria:**

- Published articles are discoverable.
- Search returns relevant results.
- Filters work independently.
- Draft content is excluded.
- Interface is keyboard-accessible.

### milestone-0.5.3 — Article Pages & Publishing Infrastructure

**Branch:** `milestone-0.5.3_blog-article-publishing`

Implement `/blog/[slug]`.

Scope:

- Article templates.
- Table of contents.
- Reading progress.
- Related articles.
- Previous and next article.
- Syntax-highlighted code blocks.
- Copy code interaction.
- Blockquotes and callouts.
- Images and captions.
- RSS feed.
- Article sitemap entries.

**Tests first:**

- Article rendering.
- Heading hierarchy.
- Code block behavior.
- RSS validity.
- Related article resolution.
- Metadata validation.

**Acceptance criteria:**

- Articles have unique SEO metadata.
- Markdown typography is consistent.
- Code blocks are readable and usable.
- RSS contains published articles only.
- No broken article navigation.

**Release target:** `v0.6.0`

---

# v0.7.0 — Contact & Conversion

**Objective:** Establish a reliable professional contact experience.

**Status:** Planned.

### milestone-0.6.1 — Contact Form Architecture

**Branch:** `milestone-0.6.1_contact-form-architecture`

Implement `/contact`.

Scope:

- Contact form.
- Name.
- Email.
- Subject or inquiry category.
- Message.
- Privacy acknowledgement where required.
- Form submission endpoint.
- Email delivery verification.

The existing configured email is:

`hola@camiicode.dev`

The current Formspree configuration must be inspected and verified before reuse. The previously documented endpoint is not automatically assumed to remain valid.

**Tests first:**

- Form schema.
- Required field validation.
- Email validation.
- Submission endpoint behavior.

**Acceptance criteria:**

- The form submits successfully.
- Messages reach the intended email inbox.
- No secrets are exposed.
- No personal information is logged unnecessarily.

### milestone-0.6.2 — Validation & Anti-Spam Protection

**Branch:** `milestone-0.6.2_contact-validation-security`

Scope:

- Client-side validation.
- Server/provider-side validation where supported.
- Honeypot.
- Spam protection.
- Rate-limit friendly UX.
- Submission state management.

**Tests first:**

- Valid submissions.
- Invalid submissions.
- Spam detection.
- Network failures.
- Duplicate submission prevention.

**Acceptance criteria:**

- Invalid messages cannot be submitted.
- Spam controls work.
- No form data is stored locally.
- No sensitive data is written to browser logs.

### milestone-0.6.3 — Contact UX & E2E

**Branch:** `milestone-0.6.3_contact-ux-e2e`

Scope:

- Loading state.
- Success state.
- Error state.
- Retry behavior.
- Accessible announcements.
- No-JavaScript fallback.
- Email alternative.

**Tests first:**

- Successful submission.
- Validation failure.
- Network failure.
- Keyboard interaction.
- Screen reader announcements.

**Acceptance criteria:**

- All submission states are understandable.
- Failures can be recovered from.
- Form works with keyboard navigation.
- `mailto:hola@camiicode.dev` remains available as fallback.

**Release target:** `v0.7.0`

---

# v0.8.0 — Complete Internationalization

**Objective:** Deliver a complete and consistent Spanish and English experience on a single canonical route set.

**Status:** Planned.

## Approved i18n architecture — single route, default Spanish

`v0.8.0` does not introduce language-prefixed routes. The canonical, unprefixed paths remain the only URLs:

```text
/
/work
/lab
/about
/resume
/blog
/contact
```

- Spanish (`es`) is the primary language and the default for every route.
- English (`en`) is available through the language control.
- Switching the language changes every piece of UI copy and every localized content string at runtime, and persists the choice, without changing the URL path.
- The document `lang` attribute reflects the active language.
- A visitor who lands on or shares a URL always receives the same path; only the rendered language differs.
- A `/es` and `/en` prefixed route strategy is explicitly rejected: it would duplicate every URL and split the canonical identity of each page.

This architecture replaces the language-prefixed strategy described in earlier drafts of this section. `milestone-0.1.10` establishes the temporary English-only baseline the dictionaries are extracted from, and `milestone-0.1.4` provides the persistence layer.

### milestone-0.7.1 — Internationalization Architecture

**Branch:** `milestone-0.7.1_i18n-single-route-architecture`

**Description:**

Build the translation layer for the single-route architecture defined above. Routes do not change; only the rendered language does.

Scope:

- Translation dictionaries for UI copy, keyed by route and component.
- Bilingual source for localized content strings.
- Language switcher that does not alter the URL.
- Language-aware navigation labels and metadata.
- Language preference persistence, built on `milestone-0.1.4`.
- Runtime application of the active language across the whole document.
- A defined fallback when a translation is missing.

**Tests first:**

- Locale resolution from the stored preference, defaulting to Spanish.
- Assertion that the built output contains no language-prefixed paths.
- Missing translation detection.
- Runtime language switch without a path change.
- Metadata regeneration on language switch.

**Acceptance criteria:**

- Routes remain unprefixed and canonical.
- Switching language changes all UI copy and localized content without changing the path.
- Missing translations fall back to Spanish and are reported by the tests.
- No language-prefixed duplicate route exists anywhere in the build output.
- No mixed-language navigation.

### milestone-0.7.2 — Complete Content Localization

**Branch:** `milestone-0.7.2_complete-content-localization`

Scope:

- Home.
- Work.
- Case studies.
- About.
- Timeline.
- Resume.
- LAB.
- Devlogs.
- Blog.
- Contact.
- Error pages.

Every item above is authored in both Spanish and English and renders in the active language on the same path.

**Tests first:**

- Translation coverage per route, in both languages.
- Content schema validation for both language variants.
- Language-specific metadata generation.
- Assertion that no internal link carries a language prefix.

**Acceptance criteria:**

- All published content is available in Spanish and English.
- No accidental language mixing within a page.
- Every internal link resolves to the same unprefixed route regardless of the active language.
- The active language is announced through the document `lang` attribute.

### milestone-0.7.3 — International SEO

**Branch:** `milestone-0.7.3_i18n-seo`

**Description:**

Validate the search-facing behaviour of a single-URL, two-language site.

Scope:

- One canonical URL per route, identical for both languages.
- Dynamic `lang` attribute that follows the active language.
- Language-aware titles, descriptions and Open Graph metadata, resolved from the active language.
- Language-aware structured data.
- Sitemap entries that list each canonical route exactly once.
- No `hreflang` alternates, because no alternate URLs exist.

**Tests first:**

- Canonical integrity: exactly one canonical URL per route.
- Assertion that no `hreflang` alternate is emitted for an unprefixed route.
- Sitemap validation: one entry per canonical route.
- Duplicate metadata detection.
- Structured data validation against the active language.

**Acceptance criteria:**

- Each route declares exactly one canonical URL.
- The `lang` attribute and the metadata agree with the rendered language.
- The sitemap lists each canonical route once.
- No `/es` or `/en` duplicate entry appears in the sitemap or in structured data.
- No conflicting locale metadata is emitted.

**Trade-off:** with one URL per page, search engines index the default Spanish version. That is the accepted consequence of the approved architecture and must be stated in the release notes.

**Release target:** `v0.8.0`

---

# v0.9.0 — Creative Motion & Interaction System

**Objective:** Elevate Camiicode.dev into an immersive, experimental and highly interactive digital experience.

**Status:** Planned.

This milestone focuses on creative execution, motion design, interaction quality and visual differentiation.

It must build upon the stable architecture developed in previous milestones.

### milestone-0.8.1 — Global Motion Design System

**Branch:** `milestone-0.8.1_motion-design-system`

Define a consistent motion language.

Scope:

- Animation tokens.
- Duration scales.
- Easing curves.
- Transition conventions.
- Page entrance choreography.
- Component animation patterns.
- Motion preferences.
- Theme-aware animations.

**Tests first:**

- Motion preference detection.
- Animation lifecycle.
- Reduced-motion fallback.
- Navigation reinitialization.

**Acceptance criteria:**

- Motion behavior follows shared conventions.
- Animations do not conflict between components.
- Reduced-motion mode remains usable.
- No unnecessary animation dependencies.

### milestone-0.8.2 — Advanced Cursor & Magnetic Interactions

**Branch:** `milestone-0.8.2_advanced-cursor-interactions`

Scope:

- Custom cursor.
- Contextual cursor states.
- Magnetic buttons.
- Interactive project cards.
- Hover previews.
- Cursor labels.
- Pointer-driven visual effects.
- Cursor transitions between pages.

**Tests first:**

- Pointer capability detection.
- Touch fallback.
- Cursor state transitions.
- Navigation lifecycle.
- Reduced-motion behavior.

**Acceptance criteria:**

- Custom cursor is enabled only for supported fine-pointer environments.
- Native cursor remains available as fallback.
- Touch interactions remain functional.
- No duplicated event listeners.
- Interactive elements retain accessible semantics.

### milestone-0.8.3 — Scroll & Page Transition Choreography

**Branch:** `milestone-0.8.3_scroll-page-choreography`

Scope:

- Scroll-triggered reveals.
- Parallax.
- Horizontal sections.
- Staggered typography.
- Image reveals.
- Page transitions.
- Shared-element transitions.
- Scroll progress indicators.
- Section-to-section choreography.

**Tests first:**

- Scroll trigger initialization.
- Trigger cleanup.
- Route transitions.
- Anchor navigation.
- Scroll restoration.
- Reduced-motion fallback.

**Acceptance criteria:**

- Animations work across every public route.
- Scroll triggers are cleaned up correctly.
- No content remains hidden when animation initialization fails.
- Browser navigation remains reliable.

### milestone-0.8.4 — Animated Backgrounds & 3D Experiences

**Branch:** `milestone-0.8.4_animated-backgrounds-3d`

Scope:

- Animated background systems.
- Abstract visual elements.
- WebGL experiments.
- Three.js interactions.
- Pointer-responsive environments.
- Background transitions.
- Dynamic visual compositions.

**Tests first:**

- Rendering initialization.
- Context-loss fallback.
- Reduced-motion behavior.
- Asset loading.
- Responsive behavior.

**Acceptance criteria:**

- 3D experiences have static or lightweight fallbacks.
- Backgrounds do not interfere with content readability.
- GPU-heavy effects are isolated.
- No unnecessary WebGL initialization on unrelated routes.

### milestone-0.8.5 — Interaction Polish & Performance

**Branch:** `milestone-0.8.5_interaction-performance-polish`

Scope:

- Interaction audit.
- Animation performance.
- Layout shift prevention.
- Asset optimization.
- Lazy loading.
- Mobile animation tuning.
- Keyboard interaction audit.

**Tests first:**

- Performance measurements.
- Responsive E2E.
- Accessibility tests.
- Navigation regression tests.

**Acceptance criteria:**

- No major interaction regressions.
- Animations remain smooth on representative hardware.
- Content remains accessible.
- Performance budgets are respected.
- Reduced-motion mode is fully functional.

**Release target:** `v0.9.0`

---

# v1.0.0 — Production Quality & Public Release

**Objective:** Deliver the complete Camiicode.dev experience with production-grade quality.

**Status:** Planned.

### milestone-0.9.1 — Full Functional Audit

**Branch:** `milestone-0.9.1_full-functional-audit`

Scope:

- Route audit.
- Link integrity.
- Content validation.
- Form verification.
- Language consistency.
- Theme consistency.
- Browser compatibility.
- Error handling.
- Navigation regression testing.

**Acceptance criteria:**

- All public routes work.
- No broken internal links.
- No unresolved critical functionality defects.
- All public content is approved.

### milestone-0.9.2 — Accessibility & Responsive Audit

**Branch:** `milestone-0.9.2_accessibility-responsive-audit`

Scope:

- WCAG 2.2 AA audit.
- Keyboard navigation.
- Screen reader testing.
- Focus visibility.
- Color contrast.
- Image alternatives.
- Motion accessibility.
- Mobile and tablet testing.

**Acceptance criteria:**

- No known critical accessibility blockers.
- All major flows work using keyboard navigation.
- Motion preferences are respected.
- Layouts work across supported screen sizes.

### milestone-0.9.3 — SEO, Security & Analytics Audit

**Branch:** `milestone-0.9.3_seo-security-analytics`

Scope:

- Technical SEO.
- Sitemap.
- Robots directives.
- Canonical integrity.
- Structured data.
- Open Graph.
- Security headers.
- Dependency vulnerability review.
- Cloudflare Web Analytics.
- Umami integration.
- Privacy-friendly event tracking.

**Analytics responsibilities:**

Cloudflare Web Analytics:

- Traffic overview.
- Page performance.
- Web vitals.

Umami:

- Custom interaction events.
- Contact conversions.
- Project engagement.
- Blog engagement.
- Navigation interactions where useful.

**Acceptance criteria:**

- No known critical or high-severity vulnerabilities remain unresolved without documented mitigation.
- Analytics operate without unnecessary duplication.
- No personal information is sent through analytics events.
- SEO metadata is validated across public pages.

### milestone-0.9.4 — Release Candidate & Production Release

**Branch:** `milestone-0.9.4_production-release`

Scope:

- Final production build.
- Full automated test suite.
- Production deployment verification.
- Final visual review.
- Release documentation.
- Changelog.
- Deployment and rollback verification.
- Production PR.

**Acceptance criteria:**

- Full quality gate passes.
- Production build succeeds.
- Both language versions work.
- Contact delivery is verified.
- All CV downloads work.
- No blocking production defects.
- Release PR from `DEV` to `master` is manually approved by Camila.
- Release tag `v1.0.0` is published.

**Release target:** `v1.0.0`

---

# 6. Global Quality Gate

Every task must pass its applicable quality checks.

The full quality gate must pass before closing a release milestone.

## 6.1 Static Validation

```bash
pnpm astro check
```

Expected:

- Zero errors.
- Zero warnings.
- Zero hints.

## 6.2 Unit Tests

```bash
pnpm vitest run
```

All relevant unit tests must pass.

## 6.3 End-to-End Tests

```bash
pnpm playwright test
```

All relevant E2E scenarios must pass.

## 6.4 Production Build

```bash
pnpm build
```

The production build must complete successfully.

## 6.5 Additional Checks

- TypeScript validation.
- Dependency vulnerability review.
- GitHub Actions checks.
- Console error review.
- Broken link detection.
- Responsive validation.
- Accessibility validation.
- Production preview verification.

The actual package scripts must be inspected before execution. Do not invent or silently replace repository commands.

## 6.6 Performance Targets

Initial production targets:

| Metric                    |   Target |
| ------------------------- | -------: |
| Lighthouse Performance    |     ≥ 95 |
| Lighthouse Accessibility  |      100 |
| Lighthouse Best Practices |      100 |
| Lighthouse SEO            |      100 |
| LCP                       |  < 2.0 s |
| CLS                       |    ≤ 0.1 |
| INP                       | ≤ 200 ms |

These are targets, not permission to sacrifice functionality or visual quality.

Measurements must use documented and reproducible conditions.

---

# 7. GitHub Agent Responsibilities

The development agent is expected to operate as a technical contributor.

## Authorized Activities

- Read repository files.
- Inspect Git history.
- Inspect Issues and Pull Requests.
- Create GitHub Issues.
- Create task branches.
- Implement approved tasks.
- Create Conventional Commits.
- Push task branches.
- Create Pull Requests.
- Update documentation.
- Execute automated tests.
- Inspect GitHub Actions.
- Review dependencies.
- Inspect security advisories.
- Report vulnerabilities.
- Review code quality.
- Propose roadmap changes.

## Restricted Activities

The agent must never:

- Approve Pull Requests.
- Merge its own Pull Requests.
- Bypass branch protection.
- Push directly to `master`.
- Push directly to `DEV` for ordinary tasks.
- Delete protected branches.
- Publish releases without authorization.
- Modify repository permissions.
- Expose secrets or private configuration.
- Introduce public content prohibited by the project owner.

## GitHub Issue Management

Every task should have a corresponding Issue.

The Issue must contain:

- Task ID.
- Objective.
- Background.
- Scope.
- Out of scope.
- Technical requirements.
- Affected stack.
- Test-first plan.
- Acceptance criteria.
- Dependencies.
- Risks.

Labels must follow the canonical taxonomy defined in `AGENTS.md` §7 and stored in
`scripts/github-labels.json` (validated by `scripts/sync-github-labels.mjs`).
The prefixed vocabularies are `type:`, `area:`, `priority:`, `status:` and
`release:`; the Dependabot-owned `dependencies` and `javascript` labels are
retained without a prefix. Every Issue carries one `type:`, at least one
`area:`, one `priority:` and one `release:` label. This section does not
reproduce the label set; `AGENTS.md` §7 is the single source of truth.

---

# 8. Living Roadmap Policy

This document is continuously maintainable.

The roadmap is not a fixed specification that prevents future improvements.

Camila may modify it at any time.

## 8.1 Adding Tasks

If a new requirement appears during an active milestone, create a new task identifier.

Example:

```text
milestone-0.1.7_add-custom-error-pages
```

The task must be incorporated into the corresponding release before that release is closed if it is necessary for its completion.

## 8.2 Modifying Existing Tasks

Tasks may be modified when:

- Requirements change.
- New technical information becomes available.
- Dependencies change.
- Bugs are discovered.
- Additional tests are necessary.
- Scope needs clarification.

Existing completed work must not be silently redefined.

## 8.3 Adding New Technologies

New libraries and tools may be introduced when justified.

The agent must document:

- Why the dependency is necessary.
- What problem it solves.
- Alternatives considered.
- Bundle and performance impact.
- Maintenance implications.
- Compatibility with the current stack.

## 8.4 Scope Changes

If a change materially affects an existing milestone:

1. Update the roadmap.
2. Identify affected tasks.
3. Update related Issues.
4. Define new acceptance criteria.
5. Update tests.
6. Obtain owner approval before implementing expanded scope.

## 8.5 Roadmap Maintenance

Every completed task must update its status.

Suggested statuses:

- `Planned`
- `Ready`
- `In Progress`
- `In Review`
- `Blocked`
- `Completed`
- `Cancelled`

The roadmap must always reflect the actual repository state.

---

# 9. Creative Direction & Reference Websites

The following websites are official visual and interaction references.

They are inspiration sources, not implementation specifications.

| Reference                    | Main inspiration                                                                             |
| ---------------------------- | -------------------------------------------------------------------------------------------- |
| https://www.fragment.im/     | Information architecture, editorial layouts, creative presentation                           |
| https://www.weflash.studio/  | Project showcases, visual storytelling, guided experiences                                   |
| https://prichard.hu/en       | Visual and interaction reference — pending review                                            |
| https://propagande.studio/   | Creative development, motion, 3D and interactive experiences                                 |
| https://diegogomes.nl/       | Primary reference for personal identity, audiovisual storytelling and portfolio presentation |
| https://www.arcmarumo.com/   | Experimental navigation, keyboard interaction and project exploration                        |
| https://fl-ex.co.kr/         | Creative agency presentation, visual composition and identity                                |
| https://modus.fantik.studio/ | WebGL, immersive environments and experimental interaction                                   |

## Creative Principles

Camiicode.dev should feel:

- Experimental.
- Expressive.
- Personal.
- Technically sophisticated.
- Visually memorable.
- Interactive.
- Editorial.
- Modern.

Avoid:

- Generic portfolio templates.
- Excessive corporate aesthetics.
- Unnecessary UI complexity.
- Animation without purpose.
- Inaccessible interactions.
- Excessive loading screens.
- Motion that prevents content consumption.

The visual experience must remain coherent across all routes.

---

# 10. Project Information Architecture

The intended final public architecture is:

```text
Camiicode.dev
│
├── Home
│
├── Work
│   ├── TomaNote
│   ├── AV Seguros Real
│   ├── VERA
│   ├── Joyería Londres
│   ├── KAJJA
│   └── Additional approved projects
│
├── LAB
│   ├── TomaNote
│   ├── KAJJA
│   ├── Microcosm
│   └── Ormma
│
├── About
│   ├── Personal introduction
│   ├── Professional history
│   ├── Horizontal museum timeline
│   └── Product Builder philosophy
│
├── Resume
│   ├── Experience
│   ├── Skills
│   ├── Education
│   ├── Certifications
│   └── Downloadable CV
│
├── Blog
│   ├── Articles
│   ├── Categories
│   ├── Tags
│   └── Individual publications
│
└── Contact
    └── Contact form
```

Every public section must have a defined purpose and consistent navigation.

---

# 11. Current Release Progress

| Release | Scope                             | Status  |
| ------- | --------------------------------- | ------- |
| 0.1.0   | Foundation & Hero                 | Shipped |
| 0.2.0   | Product Architecture & Navigation | Shipped |
| 0.3.0   | Work & Case Studies               | Planned |
| 0.4.0   | About & Professional Journey      | Planned |
| 0.5.0   | LAB & Experiments                 | Planned |
| 0.6.0   | Blog & Knowledge Hub              | Planned |
| 0.7.0   | Contact & Conversion              | Planned |
| 0.8.0   | Internationalization              | Planned |
| 0.9.0   | Creative Motion & Interaction     | Planned |
| 1.0.0   | Production Release                | Planned |

---

# 12. Final Development Principle

Camiicode.dev is an evolving personal digital product.

The objective is not simply to complete a checklist of pages.

It is to build a coherent professional platform that communicates technical capability, creative thinking, product ownership and engineering maturity.

Every implementation decision must balance:

1. Visual quality.
2. User experience.
3. Technical correctness.
4. Accessibility.
5. Performance.
6. Maintainability.
7. Professional objectives.

**The roadmap guides development, but the project owner retains final authority over scope, priorities, implementation approval and releases.**

---

**Document maintenance:** Continuous  
**Roadmap owner:** Camila Fernanda Torres Parra  
**Development model:** Incremental task branches with manually approved Pull Requests  
**Production authority:** Project owner only
