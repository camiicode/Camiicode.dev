# Changelog

All notable changes to Camiicode.dev are documented in this file.

The format is based on [Keep a
Changelog](https://keepachangelog.com/en/1.1.0/), and this project
follows [Semantic Versioning](https://semver.org/).

This changelog records changes included in approved releases. Work that
has not reached a production release belongs under `Unreleased` and must
not be presented as shipped.

------------------------------------------------------------------------

## [Unreleased]

### Added

-   A typed `work` content collection (`src/content.config.ts`) backed by Astro's
    Content Layer API and a Zod schema (`src/lib/work.ts`) covering title, slug,
    index, summary, category, year, role, responsibilities, technologies,
    overview, challenge (discover/define/deliver approach phases), results,
    cover/showcase/gallery media with mandatory alt text, featured status and
    ordering, SEO metadata, publication flag, plus optional impact highlights,
    duration, client, links, and language variants.
-   Deterministic query helpers: `getAllWorkProjects`, `getPublishedWorkProjects`,
    `getFeaturedWorkProjects`, `getWorkProjectBySlug`, `getAdjacentWorkProjects`
    and `validateWorkCollection`, with unit tests in
    `tests/unit/workCollection.test.ts`.
-   Five initial project entries under `src/content/work/`: TomaNote,
    AV Seguros Real, VERA, Joyería Londres and KAJJA (replacing Spring Step in
    the initial Work selection). KAJJA links to https://kajja.online and uses
    only verified facts.
-   Placeholder media under `public/work/<slug>/` and a drop-in guide at
    `public/work/README.md` showing exact paths and dimensions for final videos,
    GIFs and screenshots.
-   Editorial `/work` listing (`src/pages/work/index.astro`) rendering all five
    published projects from `getPublishedWorkProjects()` as numbered cards via
    `WorkCard.astro`, with category and year eyebrows, summary, role,
    technology tags, optional impact highlight pill, accessible cover media,
    and a `View case study →` CTA linking to `/work/<slug>`.
-   Progressive-enhancement category filtering via `WorkFilter.astro` and
    `src/scripts/workFilter.ts`, with an accurate live count
    (`05 case studies`) and graceful degradation without JavaScript.
-   Homepage Featured Work section now reads from `getFeaturedWorkProjects()`
    instead of hardcoded placeholder cards, with a link to `/work`.
-   Dynamic case study pages at `/work/[slug]` for all five published projects
-   Rich SEO metadata for the Work area: unique titles, descriptions, canonical
    URLs, Open Graph and Twitter card tags on `/work` and every published
    `/work/[slug]`, plus Schema.org JSON-LD (`CreativeWork` /
    `SoftwareApplication`) built only from verified collection fields (author
    "Camila Fernanda", technologies as keywords, verified `url`/`sameAs` such as
    `https://kajja.online`).
-   `@astrojs/sitemap` integration and generated `dist/sitemap-0.xml` including
    `/work` and all five `/work/<slug>` URLs.
-   Editorial 404 experience (`src/pages/404.astro`) using native theme tokens,
    a `404` indicator, recovery message, actions to `/work` and `/`, up to three
    featured case study suggestions, `noindex` directive, keyboard operability,
    custom cursor support and responsive layout.
    (`tomanote`, `av-seguros-real`, `vera`, `joyeria-londres`, `kajja`),
-   Homepage below-the-fold redesign (`src/pages/index.astro`) porting the
    `temp-index.html` prototype (about museum timeline, featured work carousel
    and case list, LAB specimens, bento notes and mask reveal) onto native
    Camiicode design tokens, reading projects from `getFeaturedWorkProjects()` /
    `getPublishedWorkProjects()`, with mobile-first CSS and an `initHome`
    initializer registered in AnimationLifecycle.
    generated from the typed `work` collection with unique titles and
    descriptions, a full-bleed hero media frame (video with poster and
    reduced-motion guard or image), metadata spec rail, overview, numbered
    challenge list, 3-phase approach cards, asymmetric 5-panel gallery,
    numbered impact grid, three related project cards, and a reduced-motion-safe
    marquee CTA. Final videos/GIFs drop into `public/work/<slug>/` without
    template edits.

### Changed

-   `ROADMAP.md` §1.3 and §10 and `AGENTS.md` §8 now list KAJJA (instead of
    Spring Step) among the initial professional portfolio candidates; KAJJA
    remains a LAB candidate and may appear in both contexts.
-   Work cards now carry the shared view-transition name so a card morphs into
    its case-study heading.
-   `/work` mosaic grid now limits to five projects and uses asymmetric desktop
    row ratios (40/60, 70/30, 100) with native theme color tokens instead of
    a hardcoded dark-blue background.

------------------------------------------------------------------------

## - 2026-12-22

### Added

-   Shared page shell and reusable page wrapper, so every public route renders
    the same header, full-screen menu, footer, hairline grid and skip link.
-   Global navigation driven by the shared route map: Inicio, Trabajo, LAB,
    Sobre mí, CV, Blog and Contacto, with inline navigation for wide viewports
    and the existing full-screen menu for every viewport.
-   A centralized animation lifecycle: one controller owns the page
    initializers, mounting is idempotent, teardown runs newest-first and a
    changing `prefers-reduced-motion` preference re-applies every effect.
-   A read-only `window.__ccAnimation` audit surface reporting the live Lenis,
    cursor, resize and ScrollTrigger counts, plus Three.js scene lifetime.
-   A persisted language preference shared by the whole document: the stored
    choice is restored before the first paint, reapplied after every view
    transition, and mirrored on `<html lang>` and `data-lang`.
-   A three-way theme preference — Light, Dark and System — stored under
    `cc-theme`. System resolves through `prefers-color-scheme` before the first
    paint and follows live operating system changes, the previous `light` and
    `dark` values keep working, and the control is a keyboard-operable radio
    group that exposes the selected mode.
-   A canonical GitHub label taxonomy (`type:`, `area:`, `priority:`,
    `status:`, `release:`) with a committed manifest (`scripts/github-labels.json`)
    and a sync/audit script (`scripts/sync-github-labels.mjs`) that validates
    and applies it, documented in `AGENTS.md` §7 and `ROADMAP.md` §7.
-   A GitHub Actions quality gate that runs `pnpm astro check`,
    `pnpm test:unit`, `pnpm test:e2e` and `pnpm build` on every pull request into
    `DEV` or `master` and every push to either branch, uploading the Playwright
    report when a step fails.
-   `docs/DEPLOYMENT.md`, documenting the Cloudflare Pages Git integration, the
    production and preview branches, environment variable handling, and the
    rollback procedure through both the dashboard and a `git revert` pull
    request.

### Changed

-   The Hero primary role/positioning headline now reads "AI ENGINEER & FULLSTACK"
    (small) and "DEVELOPER" (large) instead of "Creative Web Developer".
-   The header is now a minimalist bar: `Header.astro` renders only the brand
    wordmark and the menu toggle button, and the inline primary navigation list
    was removed. Primary navigation lives exclusively in the full-screen menu
    (`Menu.astro`) and the footer (`Footer.astro`), eliminating the duplicate
    labels that appeared when the overlay opened.
-   The public interface is now English-only until `v0.8.0` reintroduces
    bilingual rendering: navigation, menu, footer, page headings, leads, empty
    states, the 404 page, accessible names, `alt` text and every page title and
    description are translated, while `<html lang>` declares `en` by default.
    The CV selector still offers the Spanish and English PDFs, and the
    translation adds, removes and strengthens no factual claim.
-   Navigation links now target real application routes instead of
    homepage-only anchors, and the footer contact call to action points at
    `/contact`.
-   Active navigation entries are announced with `aria-current` and highlighted
    for both exact and nested routes.
-   The menu selector and the CV download now write the same language
    preference, so choosing a language anywhere updates the document, both
    selectors and the downloaded document together.
-   The default language is English while the English baseline from
    `milestone-0.1.10` is in progress. A previously stored CV-only language is
    migrated once, so an earlier choice is not silently discarded.
-   Local environment files are ignored by pattern instead of two hardcoded
    names, so `.env.local` and other variants can no longer be committed by
    accident; `.env.example` stays committable for documentation.
-   Internal navigation now runs through Astro View Transitions: pages swap
    client-side, work and LAB cards morph into their case-study headings, and
    every client script re-initializes per page while releasing its listeners,
    GSAP tweens and ScrollTriggers before the document is swapped. The
    choreography is disabled under `prefers-reduced-motion`.
-   Full-screen menu rows keep the custom cursor on the pointer: menu entries
    resolve to a precise cursor state and the ring no longer jumps towards the
    row centre, while compact controls outside the overlay keep their magnetic
    pull. `data-cursor-no-pull` opts any subtree out of both the ring pull and
    the magnetic translation, and the overlay chrome uses it so nothing moves
    under the cursor inside the overlay.

### Fixed

-   The custom cursor is now consistent across the interface: the interactive
    selector list is declared once and mirrored by the stylesheet, so links,
    buttons, `role="button"` surfaces, summaries, labels, button-like inputs,
    magnetic controls and tilted cards all run under the ring without leaking
    the native pointer. Every scattered `cursor: pointer` declaration is folded
    into one fallback rule, text fields keep their native caret, and touch or
    reduced-motion visitors keep the native pointer everywhere.
-   Smooth scrolling, the custom cursor and magnetic effects no longer outlive
    the page they belong to, and turning reduced motion on releases the smooth
    scroller instead of waiting for a reload.
-   ScrollTrigger recalculates once per resize burst instead of once per resize
    event, and any trigger created outside the page context is killed on
    teardown.
-   The hero scene now releases its WebGL context when it is disposed, so
    navigating back and forth cannot exhaust the browser's context limit.

### Security

-   Every advisory in the dependency tree is now closed: a documented audit of
    `pnpm audit` and `pnpm audit --prod` recorded 40 findings (0 critical, 15
    high, 18 moderate, 7 low) reaching the build through `astro` and its
    transitive subtree, and a non-breaking refresh resolved all of them without
    an override or an advisory suppression. `docs/SECURITY_AUDIT.md` records each
    finding, its dependency path and its decision.
-   A regression suite fails if a resolved version of `astro`, `devalue`,
    `sharp`, `smol-toml`, `source-map-js`, `undici`, `vite` or `zod` falls below
    the version that fixes its advisories.

### Documentation

-   Release and repository documentation updated for `v0.2.0`: navigation
    placement rule in `AGENTS.md`, milestone status and header metadata in
    `ROADMAP.md`, and the GitHub label taxonomy references.

------------------------------------------------------------------------

## \[0.1.0\] --- 2026-12-02

### Added

-   Initial public MVP of Camiicode.dev.
-   Astro 7 application architecture with Vite and React Islands.
-   Tailwind CSS v4 styling foundation and hairline grid system.
-   Interactive 3D star-diamond hero experience.
-   Scroll-driven 3D separation effect.
-   Portrait with pointer-driven depth interaction.
-   Custom magnetic cursor for supported fine-pointer devices.
-   Magnetic button interactions.
-   Dark and light theme foundation with pre-paint restoration.
-   Bilingual CV download links for Spanish and English.
-   Full-screen GSAP navigation menu.
-   Baseline Vitest and Playwright test coverage.

### Notes

-   This release represents the initial public MVP, not the final
    portfolio experience.
-   The product roadmap remains open to owner-directed changes.
-   The release date above is the documented baseline date; verify the
    actual Git tag and publication timestamp in GitHub before treating
    it as authoritative release metadata.

------------------------------------------------------------------------

## Changelog maintenance rules

-   Add unreleased work under `Unreleased`.
-   Do not list unfinished or merely planned work as released.
-   Group changes under `Added`, `Changed`, `Deprecated`, `Removed`,
    `Fixed`, `Security` where applicable.
-   Keep entries concise and user-facing.
-   Link issue or PR references when available.
-   On release, move the relevant entries from `Unreleased` into a
    versioned section.
-   Include the release date in ISO format: `YYYY-MM-DD`.
-   Do not invent release dates, tags, issue numbers or PR numbers.
-   Update the changelog through a focused documentation commit.
