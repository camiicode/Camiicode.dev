# Deployment

Camiicode.dev is a static Astro site published by **Cloudflare Pages**. This
document describes how a build is produced, how the branches map to
environments, how configuration is supplied, and how to roll a deployment back.

The repository holds no Cloudflare account identifier, API token or project
name. Those live in the Cloudflare dashboard and, when a local script needs
them, in an untracked `.env` file.

## Environments

| Git branch | Cloudflare Pages environment | URL                                  | Source of truth        |
| :--------- | :--------------------------- | :----------------------------------- | :--------------------- |
| `master`   | Production                   | `https://camiicode.dev`              | latest approved release |
| `DEV`      | Preview (branch deployment)  | `https://dev.<project>.pages.dev`    | integration branch      |
| any other  | Preview (branch deployment)  | `https://<branch>.<project>.pages.dev` | task branch           |

- Only `master` publishes to the production domain. `DEV` and every task branch
  produce preview deployments, so a change can be inspected on a real URL
  before it is approved.
- Production deploys only when the release Pull Request from `DEV` into
  `master` is approved and merged by Camila. A failed build leaves the previous
  production deployment serving; Cloudflare Pages never promotes a failed
  build.
- The preview and production environments of a Cloudflare Pages project have
  separate environment variable sets. A variable added to one is not available
  in the other.

## Cloudflare Pages Git integration

The project is connected to this GitHub repository through the Pages **Git
integration**. The dashboard configuration is:

| Setting                  | Value                                          |
| :----------------------- | :--------------------------------------------- |
| Production branch        | `master`                                       |
| Framework preset         | `Astro` (or `None`, see the note below)         |
| Build command            | `pnpm build`                                   |
| Build output directory   | `dist`                                         |
| Root directory           | repository root                                |
| Node.js version          | `22`                                           |
| Package manager          | `pnpm` (detected from `pnpm-lock.yaml`)         |

Notes:

- The framework preset only fills in build command and output defaults; the two
  values above are authoritative. If the preset adds its own command, the build
  command field wins.
- The build runs in a clean checkout. It must not depend on local state, an
  untracked file or a running dev server. `pnpm test:e2e` is **not** part of the
  Pages build; it runs in GitHub Actions.
- `astro.config.mjs` keeps the default static output and declares
  `site: 'https://camiicode.dev'`. No adapter is installed, because the site is
  fully static.
- Build logs are available per deployment in the dashboard. A failing build is a
  failing release: do not retry it repeatedly in the hope that it passes, fix
  the cause on a branch first.

## Environment variables

- Public values that must exist at build time are added in **Cloudflare Pages →
  Settings → Environment variables**, separately for Production and Preview.
- Secrets are never committed. Locally they belong in `.env` or `.env.local`,
  which are ignored by Git; `.env.example` documents the names only, never the
  values.
- The deployment build does not need a Cloudflare API token. The Git integration
  authenticates itself, so no `CLOUDFLARE_API_TOKEN`, account identifier or
  `wrangler` credential is stored in this repository or in the workflow.
- A variable that changes the rendered output requires a new deployment, not a
  reload: Pages bakes build-time values into the static files.

## Continuous integration

`.github/workflows/ci.yml` runs the same gate that a reviewer runs locally, on
every pull request targeting `DEV` or `master` and on every push to either
branch:

1. `pnpm astro check`
2. `pnpm test:unit`
3. `pnpm test:e2e`
4. `pnpm build`

The workflow installs dependencies with `--frozen-lockfile`, installs the
Chromium browser Playwright needs, and uploads the Playwright report as an
artifact when a step fails. It has no bypass: `continue-on-error`, `|| true` and
skipping tests are not used, so a red job blocks the merge. It holds no
credential and makes no Cloudflare API call.

Because the E2E suite builds and serves the production output itself, a passing
E2E run also proves the Pages build command works.

## Local reproduction of a failed build

```sh
pnpm install --frozen-lockfile
pnpm astro check
pnpm test:unit
pnpm test:e2e
pnpm build
```

`pnpm test:e2e` builds the site and serves it on `http://127.0.0.1:4322`, so it
never collides with a dev server on port 4321. If a CI failure is not
reproducible locally, compare the Node.js version (22 in CI and in Pages), the
lockfile state and the environment variables of the failing environment.

## Rollback

A rollback must restore service quickly; the code base is corrected afterwards
through the normal branch and review flow.

### Option A — roll back the deployment (fastest, no commit)

1. Open **Cloudflare Pages → the project → Deployments**.
2. Find the last deployment that was known to be good for the affected
   environment.
3. Open its actions menu and choose **Rollback to this deployment**.
4. Confirm, then verify the production URL renders correctly and the browser
   console is clean.

Rolling back republishes an existing build; it does not change Git. The next
push to the branch deploys again from the current commit, so the bad commit will
be live unless it is reverted in Git as well. Always follow Option A with Option
B when the fault is in the code.

### Option B — revert the commit in Git

1. Identify the merge commit or the offending commit on `DEV` (`git log`).
2. Create a branch from the latest `DEV`:
   ```sh
   git switch -c hotfix/revert-<short-description> origin/DEV
   ```
3. Revert without rewriting shared history:
   ```sh
   git revert -m 1 <merge-commit>
   ```
   `-m 1` keeps the first parent and is required for a merge commit. For a plain
   commit, omit it.
4. Run the full gate locally, then push the branch and open a Pull Request
   targeting `DEV` that states what is being reverted and why.
5. After approval and merge, the preview deployment of `DEV` verifies the fix.
   Promote it with the normal release Pull Request from `DEV` into `master`.

Never resolve a production incident with `git push --force`, `git reset` on a
shared branch or a direct commit to `master`. The revert Pull Request is the
only history-preserving route, and Camila is the only person who approves and
merges it.

### Verifying a rollback

- The production URL returns the expected page, with the expected theme and
  language behaviour.
- The browser console shows no errors and no failed asset requests.
- Navigation between `/`, `/work`, `/lab`, `/about`, `/resume`, `/blog` and
  `/contact` still works.
- The deployment list shows the rollback as the active production deployment.

## Troubleshooting

| Symptom                                        | First check                                                                                                     |
| :--------------------------------------------- | :-------------------------------------------------------------------------------------------------------------- |
| Build fails in Pages, passes locally           | Node.js version (must be 22), a missing but ignored `.env` value, or a case-sensitive file path.                 |
| Stale content after a successful build         | The deployment cache; use **Retry deployment** with the cache cleared, then confirm `dist` is the output directory. |
| Assets 404 on the preview URL                  | Build output directory is not `dist`, or an absolute path bypassed Astro's `base`.                              |
| `pnpm install` fails in CI                     | `pnpm-lock.yaml` is out of sync with `package.json`; regenerate it locally and commit it.                       |
| E2E passes locally, fails in CI                | A test relies on a locally running dev server or on a non-deterministic timing assumption.                       |
| Preview built from the wrong commit            | The Pages project's production branch is not `master`, or the branch was not pushed.                             |

Caches to be aware of: the pnpm store in Actions, the Playwright browser cache,
and the Cloudflare Pages build cache. Clearing the Pages cache is safe; it only
slows the next build.
