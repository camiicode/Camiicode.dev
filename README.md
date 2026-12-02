# Camiicode.dev

Personal portfolio of Camila Torres — creative web developer and UX/UI designer based in Medellín,
Colombia. Built as a fast, accessible, motion-driven single page with a Three.js hero scene.

## Stack

| Layer      | Choice                                              |
| :--------- | :-------------------------------------------------- |
| Framework  | Astro 7 (static output)                             |
| Islands    | React 19 (`HeroScene`)                              |
| Styling    | Tailwind CSS v4 + design tokens in `global.css`     |
| 3D         | Three.js (star diamond, scroll separation)          |
| Motion     | GSAP + ScrollTrigger, Lenis smooth scroll           |
| Quality    | Vitest (unit), Playwright (E2E), `astro check`      |

## Quick start

```sh
pnpm install
pnpm dev            # http://localhost:4321
```

Other scripts:

| Command          | Action                                                     |
| :--------------- | :--------------------------------------------------------- |
| `pnpm build`     | Production build into `dist/`                              |
| `pnpm preview`   | Serve the production build                                  |
| `pnpm test:unit` | Run Vitest unit tests                                       |
| `pnpm test:e2e`  | Build, serve on port 4322 and run the Playwright suite      |
| `pnpm test`      | Run both suites                                             |
| `pnpm astro check` | Type and template diagnostics (must stay at 0/0/0)       |

The E2E suite runs against the production build on `http://127.0.0.1:4322` so it never collides with
a local dev server.

## Structure

```text
src/
├─ components/astro/   # Section markup: Hero, Menu, Header, Footer, CV, cursor, FX
├─ components/react/   # HeroScene island (Three.js canvas)
├─ layouts/            # BaseLayout: head, theme boot script, script graph
├─ lib/                # Framework-free logic covered by unit tests
├─ pages/              # index.astro (homepage composition)
├─ scripts/            # DOM wiring: scroll, menu, cursor, tilt, magnetic, cv
├─ styles/             # Design tokens, section surfaces, components
└─ three/              # Scene, star geometry and palettes
tests/
├─ unit/               # Vitest (jsdom): theme, CV, content integrity
└─ e2e/                # Playwright: homepage, menu, theme, CV downloads
```

## Features

- Interactive 3D star diamond that separates in Z while the hero scrolls away.
- Black-and-white portrait floating in front of the scene with pointer-driven depth.
- Magnetic custom cursor for fine pointers, with view/expand states on cards.
- Dark and light palettes with WCAG AA verified contrast and pre-paint theme restore.
- Bilingual CV download (Spanish/English) with a persisted language choice.
- Full-screen menu with focus management, inert background and reduced-motion support.

## Contributing

`AGENTS.md` defines the binding engineering rules (English-only code, TDD, Conventional Commits,
mobile-first CSS, quality gate). `ROADMAP.md` holds the milestone scope from `0.1.0` to `0.6.0`.
