# Dependency Security Audit

**Scope:** `milestone-0.1.7 — Dependency Vulnerability Audit & Remediation`
(`ROADMAP.md` § 5, `v0.2.0 — Product Architecture & Navigation`).
**Audited tree:** `origin/DEV` at `08fd199`, before any dependency change.
**Date:** 2026-12-03.
**Owner of the decision:** Camila Fernanda Torres Parra.

This document is the evidence record required by `AGENTS.md` § 9. It captures the
baseline of every open advisory in the dependency tree, the decision taken for each
one, and the measured effect of the remediation. It records what was verified, not
what was assumed: a finding is only marked remediated because the resolved version
in `pnpm-lock.yaml` and a re-run audit confirm it.

------------------------------------------------------------------------

## 1. Method

The audit was taken on a clean working tree before touching `package.json` or
`pnpm-lock.yaml`, then repeated after the remediation.

```bash
pnpm audit --json            # full tree, including devDependencies
pnpm audit --prod --json     # production tree only
pnpm outdated                # candidate versions inside the declared ranges
pnpm why <package>           # dependency path of every resolution
```

Tooling: Node.js 24.22.1, pnpm 12.14.0, `lockfileVersion: '9.0'`.
The repository's own `engines.node` floor is `>=22.12.0`, and CI runs Node 22.

The GitHub side was also inspected: Issue `#16` (this task) and the security Issues
`#3`–`#10` generated from Dependabot alerts. Those Issues and the `pnpm audit` output
describe the same advisory set; the audit is the authoritative list because it resolves
the paths that the alert summaries omit.

------------------------------------------------------------------------

## 2. Baseline — before any change

`pnpm audit` and `pnpm audit --prod` returned the **same 40 advisories**:

-   **0 critical**
-   **15 high**
-   **18 moderate**
-   **7 low**

Every finding reaches the tree through `astro@7.3.1` (direct dependency) or through
its transitive subtree (`devalue`, `undici`, `sharp`, `smol-toml`, `source-map-js`,
`vite`, `zod`). No advisory was reported for `react`, `react-dom`, `gsap`, `lenis`,
`three`, `tailwindcss` or the test toolchain itself.

Summary by package:

| Package | Highest severity | Advisories | Vulnerable range | Patched range | Entrance |
| --- | --- | --- | --- | --- | --- |
| `astro` | Moderate | 4 | `<7.3.2`, `<=7.3.2`, `<=7.4.4`, `<=7.4.6` | `>=7.4.7` | direct dependency |
| `devalue` | High | 7 | `<=5.9.2` | `>=5.9.3` | `astro` |
| `sharp` | High | 1 | `<0.35.5` | `>=0.35.5` | `astro` |
| `smol-toml` | Moderate | 1 | `<=1.8.0` | `>=1.9.0` | `astro` |
| `source-map-js` | High | 1 | `>=1.0.0 <1.2.2` | `>=1.2.2` | `astro`, `@astrojs/react`, `@tailwindcss/vite`, `vitest` |
| `undici` | High | 19 | `<8.12.2` | `>=8.12.2` | `astro > unifont` |
| `vite` | High | 6 | `>=8.2.0 <=8.2.3` | `>=8.2.4` | `astro`, `@astrojs/react`, `@tailwindcss/vite`, `vitest` |
| `zod` | High | 1 | `<4.6.6` | `>=4.6.6` | `astro` |

### 2.1 Advisory detail

Every identifier below was reported by the baseline audit and is now covered by
`tests/unit/securityAudit.test.ts`.

| Advisory | Package | Severity | Vulnerable range | Summary |
| --- | --- | --- | --- | --- |
| GHSA-j22f-vq7h-c4qm | `devalue` | High | `>=5.1.0 <=5.9.2` | `stringify`/`uneval` serialize shared memory |
| GHSA-mcm9-63f2-9j32 | `devalue` | High | `<=5.9.2` | Repeated primitive strings cause quadratic expansion in `uneval` |
| GHSA-x5rw-q4pp-hg5g | `devalue` | High | `>=5.8.0 <=5.9.2` | `stringifyAsync` can cause an unhandled rejection despite a caught promise |
| GHSA-r9w8-h9r3-54w4 | `devalue` | High | `<=5.9.2` | Custom `ArrayBuffer` revivers can bypass typed-array allocation validation |
| GHSA-hx4r-w6wj-j8fg | `devalue` | Moderate | `<=5.9.2` | Residual sparse-array CPU amplification in `uneval` |
| GHSA-4q55-j62x-fr9h | `devalue` | Moderate | `<=5.9.2` | Malformed null-prototype keys bypass `__proto__` rejection |
| GHSA-wf3x-273g-mvxv | `devalue` | Low | `>=1.0.0 <=5.9.2` | Sparse arrays emitted by `uneval` cause eager allocation |
| GHSA-wq5f-xc86-pv6w | `sharp` | High | `<0.35.5` | Vulnerability in the `librsvg` dependency |
| GHSA-68fv-2mgg-jv7q | `source-map-js` | High | `>=1.0.0 <1.2.2` | Event-loop denial of service through indexed source-map section offsets |
| GHSA-r4xh-jqrq-34v2 | `smol-toml` | Moderate | `<=1.8.0` | Quadratic-time `parse()` from key rescanning |
| GHSA-4w7w-5xrc-9h26 | `undici` | High | `>=8.0.0 <8.12.2` | Cache poisoning and cross-user disclosure via cross-origin redirects |
| GHSA-2m5v-pch6-74hx | `undici` | High | `>=8.0.0 <8.12.2` | TLS certificate validation bypass via dropped `tls` options in `Agent` |
| GHSA-qrxm-fqhp-jwvm | `undici` | High | `>=8.0.0 <8.12.2` | Denial of service via TLS 1.2 certificate-changing renegotiation |
| GHSA-xjj6-f33q-929c | `undici` | High | `>=8.0.0 <8.12.2` | Denial of service via unhandled error on excessive content-encodings |
| GHSA-rfgv-xxqx-mfg5 | `undici` | High | `>=8.0.0 <8.10.2` | Denial of service via unrequested WebSocket subprotocol |
| GHSA-w293-vg96-wgc3 | `undici` | High | `>=8.0.0 <8.10.2` | TLS certificate validation bypass via dropped connect options in `BalancedPool` |
| GHSA-vp8m-p9jh-q5pm | `undici` | High | `>=8.10.0 <8.10.2` | Cross-origin cache poisoning via missing origin isolation in interceptors |
| GHSA-3wwx-pv8p-q78v | `undici` | Moderate | `>=8.1.0 <8.10.2` | Denial of service in WebSocket `permessage-deflate` decompression |
| GHSA-pmjh-fq2x-6v4x | `undici` | Moderate | `>=8.0.0 <8.10.2` | Denial of service via orphaned `RetryHandler` response body |
| GHSA-3xpg-4rpp-hhhm | `undici` | Moderate | `>=8.0.0 <8.10.2` | Denial of service via unbounded decompression of compressed responses |
| GHSA-2jfj-6hjv-fm6j | `undici` | Moderate | `>=8.0.0 <8.10.2` | Cross-user cookie disclosure via `Set-Cookie` caching in shared caches |
| GHSA-rx4f-c7p8-82vq | `undici` | Moderate | `>=8.0.0 <8.10.2` | Denial of service via `WebSocketStream` unclean close |
| GHSA-4qv8-2p9j-2685 | `undici` | Moderate | `>=8.0.0 <8.12.2` | Denial of service via unbounded memory in the `EventSource` parser |
| GHSA-f72v-6w45-q472 | `undici` | Moderate | `>=8.0.0 <8.12.2` | Subresource Integrity bypass via non-lowercase algorithm tokens |
| GHSA-9fm3-97px-rjf6 | `undici` | Moderate | `>=8.0.0 <8.12.2` | Denial of service via unbounded automatic PONG buffering |
| GHSA-55wc-3pg8-jfw6 | `undici` | Moderate | `>=8.0.0 <8.12.2` | Denial of service via unhandled exception in the decompress interceptor |
| GHSA-r53p-7pc4-xj5r | `undici` | Low | `>=8.0.0 <8.10.2` | Downstream response splitting via the retry interceptor |
| GHSA-2gqq-gqf2-x968 | `undici` | Low | `>=8.0.0 <8.10.2` | Response truncation via oversized chunked responses in the dump interceptor |
| GHSA-8436-99hf-9mmv | `undici` | Low | `>=8.0.0 <8.10.2` | Caching and replay of unsafe HTTP method responses |
| GHSA-587h-7wmj-h5pm | `vite` | High | `>=8.2.0 <=8.2.3` | `fs.existsSync()` existence check can be bypassed on Windows |
| GHSA-698v-4r3x-3vcv | `vite` | Moderate | `>=8.2.0 <=8.2.3` | `launch-editor` `escapeCmdArgs()` omits `%` escaping on Windows |
| GHSA-r825-w8mm-5pxw | `vite` | Moderate | `>=8.2.0 <=8.2.3` | Editor CLI flag misinterpretation causing arbitrary command execution |
| GHSA-rq7h-c2jc-7f22 | `vite` | Moderate | `>=8.2.0 <=8.2.3` | Files outside `server.fs.allow` served on non-Windows machines |
| GHSA-vfpm-58rq-9qcg | `vite` | Moderate | `>=8.2.0 <=8.2.3` | First 4 bytes of files outside `server.fs` exposed by `?vite-wasm-instance` |
| GHSA-9jrq-w75r-8gcw | `vite` | Low | `>=8.2.0 <=8.2.3` | Cross-origin script execution through Vite custom middleware |
| GHSA-98hj-9722-w3j8 | `astro` | Moderate | `<7.3.2` | Reflected/stored XSS via unescaped `<script>`/`<style>` content in JSX/MDX |
| GHSA-r3h5-4585-7x3w | `astro` | Moderate | `>=5.14.3 <=7.4.6` | Image endpoint in `@astrojs/node` can read sibling output directories |
| GHSA-mpr7-6m5w-76rw | `astro` | Low | `>=7.1.0 <=7.3.2` | Arbitrary CSS injection in Astro View Transitions |
| GHSA-mh32-jxcr-mh9f | `astro` | Low | `<=7.4.4` | XSS via attribute injection in dynamic tag names |
| GHSA-mrhx-c7xc-m3w5 | `zod` | High | `<4.6.6` | Memory exhaustion while validating oversized constrained collections |

### 2.2 Dependency paths

The path below is the resolved chain from this project to the vulnerable package.
Paths are shown once per package; the lockfile diff in the pull request shows every
resolution.

-   `astro` — `.>astro` (direct dependency).
-   `devalue` — `.>astro>devalue`.
-   `sharp` — `.>astro>sharp`.
-   `smol-toml` — `.>astro>smol-toml`, `.>astro>@astrojs/internal-helpers>smol-toml`,
    `.>astro>@astrojs/markdown-satteri>@astrojs/internal-helpers>smol-toml`.
-   `undici` — `.>astro>unifont>undici`.
-   `source-map-js` — `.>astro>vite>postcss>source-map-js`,
    `.>astro>svgo>css-tree>source-map-js`, `.>astro>svgo>csso>css-tree>source-map-js`,
    `.>astro>unifont>css-tree>source-map-js`, `.>astro>magicast>source-map-js`,
    `.>@astrojs/react>@vitejs/plugin-react>vite>postcss>source-map-js`,
    `.>@tailwindcss/vite>vite>postcss>source-map-js`,
    `.>@tailwindcss/vite>@tailwindcss/node>source-map-js`,
    `.>vitest>vite>postcss>source-map-js`.
-   `vite` — `.>astro>vite`, `.>astro>vitefu>vite`,
    `.>@astrojs/react>@vitejs/plugin-react>vite`,
    `.>@tailwindcss/vite>vite`, `.>vitest>vite`, `.>vitest>@vitest/mocker>vite`.
-   `zod` — `.>astro>zod`.

### 2.3 Exposure on a static Cloudflare Pages site

Cloudflare Pages builds the project from the repository and serves the generated
`dist/` directory. Only the emitted HTML, CSS, JavaScript and images are reachable
from the internet; `node_modules` never ships. That distinction drives the risk
assessment below, and it is the reason the findings were treated as a baseline to
close rather than as an incident.

-   **Build-time only:** `sharp`, `smol-toml`, `source-map-js` and the `vite` findings
    are executed by the build or dev server with repository-owned inputs. They are
    still remediated, but a visitor to the deployed site cannot reach those code
    paths.
-   **Build and server-side rendering:** `astro`, `devalue` and `zod` run while pages
    are generated. Inputs come from the repository's own content collections, not from
    request data, so the injection and deserialization advisories have no untrusted
    source on this site.
-   **Client-bound code:** the `undici` advisories travel into the build through
    `astro > unifont`; no code that ships to the browser uses `undici` as a fetch
    client. The risk was therefore build-machine availability, not visitor data.
-   **Not a mitigation:** exposure reasoning explains priority, it does not close a
    finding. All 40 advisory instances are remediated by the versions recorded in
    section 3.

------------------------------------------------------------------------

## 3. Remediation applied

A single non-breaking refresh inside the ranges the project already declared:

```bash
pnpm update --depth 100
```

No dependency was added, removed, replaced or forced beyond a range declared by its
parent package. `package.json` only moved the declared ranges of the packages that
were refreshed directly (`astro`, `lenis`, `@playwright/test`).

| Package | Before | After | Relation |
| --- | --- | --- | --- |
| `astro` | `7.3.1` | `7.4.14` | direct, minor upgrade inside `^7.3.1` |
| `devalue` | `5.9.2` | `6.0.4` | transitive; `astro@7.4.14` declares `devalue: ^6.0.4` |
| `undici` | `8.10.1` | `8.14.0` | transitive; only one resolution remains |
| `vite` | `8.2.2` | `8.4.1` | transitive; `astro@7.4.14` declares `vite: ^8.4.0` |
| `sharp` | `0.35.4` | `0.35.6` | transitive; `astro@7.4.14` declares `sharp: ^0.35.4` |
| `smol-toml` | `1.8.0` | `1.9.1` | transitive; `astro@7.4.14` declares `smol-toml: ^1.9.1` |
| `source-map-js` | `1.2.1` | `1.3.0` | transitive, inside `^1.2.x` |
| `zod` | `4.5.4` | `4.6.7` | transitive; `astro@7.4.14` declares `zod: ^4.6.7` |
| `lenis` | `1.3.29` | `1.3.30` | direct, patch refresh |
| `@playwright/test` | `1.65.1` | `1.65.2` | dev, patch refresh |

Notes on the two resolutions that look like majors:

-   `devalue@6.0.4` and `zod@4.6.7` are what `astro@7.4.14` itself asks for. The
    project never declared either package, so no project-level major bump was made and
    no override was needed to obtain the fix.
-   `typescript` stays at `6.0.3`: the available `7.0.2` is a major upgrade and is out
    of scope for this task (`ROADMAP.md` § 8.3 requires its own approval).

### 3.1 Compatibility review

-   `astro` moved one minor (`7.3.1` → `7.4.14`). The project uses the static build,
    `ClientRouter`, content collections and one React integration; the full quality
    gate (static analysis, 248 unit tests, 47 end-to-end tests and the production
    build) covers each of those surfaces and passed on the new version.
-   `vite`, `devalue`, `zod`, `sharp`, `smol-toml` and `source-map-js` are not imported
    by application code. Their compatibility is bounded by the parent package that
    declares them, and the build plus the Playwright suite exercise the result.
-   No peer dependency warning was produced by the install, and no API in
    `src/` needed a change.

### 3.2 Bundle and performance impact

Measured on the same machine before and after the upgrade, comparing the emitted
`dist/` directory (`dist/` from the pre-upgrade tree was preserved for the
comparison):

| Output | Before | After | Delta |
| --- | --- | --- | --- |
| JavaScript (all emitted files) | 967,324 B | 966,951 B | −373 B (−0.04%) |
| CSS | 37,371 B | 37,392 B | +21 B (+0.06%) |
| HTML (17 pages) | 298,860 B | 299,402 B | +542 B (+0.18%) |
| Emitted files | 31 | 31 | 0 |
| `_astro` assets | 9 | 9 | 0 |

The change is inside build noise: no new asset, no new dependency graph on the client
and no additional request. The build still emits 17 pages.

------------------------------------------------------------------------

## 4. Decisions

| Package | Advisories | Decision | Evidence |
| --- | --- | --- | --- |
| `astro` | 4 | Remediated — upgrade to `7.4.14` | `pnpm audit` clean, gate green |
| `devalue` | 7 | Remediated — resolved `6.0.4` by `astro@7.4.14` | `pnpm why devalue` |
| `sharp` | 1 | Remediated — resolved `0.35.6` | `pnpm why sharp` |
| `smol-toml` | 1 | Remediated — resolved `1.9.1` | `pnpm why smol-toml` |
| `source-map-js` | 1 | Remediated — resolved `1.3.0` | `pnpm why source-map-js` |
| `undici` | 19 | Remediated — resolved `8.14.0` | `pnpm why undici` |
| `vite` | 6 | Remediated — resolved `8.4.1` | `pnpm why vite` |
| `zod` | 1 | Remediated — resolved `4.6.7` | `pnpm why zod` |

**Deferred findings: none.** Every advisory in the baseline has a resolved version at
or above its patched range, so no mitigation statement is owed for this audit.

Two controls were deliberately **not** used:

-   No `pnpm.overrides`, `resolutions` or manual lockfile pin was added to force a
    patched version. The fixes came from the ranges the parents declare.
-   No severity threshold, `audit-level` change or ignore list was configured, and no
    repository security setting (Dependabot, branch protection, rulesets, alert
    settings) was modified. The audit result is the unfiltered output of
    `pnpm audit`.

No advisory suppression of any kind is present in this repository.

### 4.1 Follow-up proposals (not implemented here)

-   A scheduled `pnpm audit --prod` job in CI, failing on `high` and `critical`, so a
    new advisory is reported by the pipeline instead of by a manual audit. It is a new
    guard, not a fix, and belongs to its own task with its own Issue.
-   A `typescript` 7 evaluation with its own compatibility review, since the available
    major is intentionally out of scope here.
-   Closing the Dependabot Issues `#3`–`#10` once this pull request is merged and the
    alerts are re-checked in GitHub Security; that step needs the repository owner,
    because the agent must not modify security settings.

------------------------------------------------------------------------

## 5. Verification

After the remediation, on the task branch:

```bash
pnpm audit          # No known vulnerabilities found
pnpm audit --prod   # No known vulnerabilities found
pnpm test:unit      # tests/unit/securityAudit.test.ts included
```

The regression suite `tests/unit/securityAudit.test.ts` encodes the table in section
2.1: it fails if any resolvable instance of those eight packages drops below its
patched version, if a `pnpm.overrides`/`resolutions`/`audit-level` entry appears, or if
this document loses a finding. Its thresholds are the patched minimums, not the
current resolutions, so a future downgrade is caught even though the exact versions
will keep moving.

`pnpm audit` is not part of the default test run because it needs the registry; the
static assertions above are the offline guard, and the live audit is reproduced with
the command in section 1. The next audit should be compared against the baseline in
section 2.
