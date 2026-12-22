# AGENTS.md --- Camiicode.dev

**Project owner:** Camila Fernanda Torres Parra\
**Production branch:** `master`\
**Integration branch:** `DEV`\
**Current baseline:** `v0.1.0` (`milestone-0.1.0`)\
**Status:** Mandatory repository instructions

This document defines the rules every AI development agent and human
contributor must follow when working in this repository. `ROADMAP.md`
defines planned scope and acceptance criteria. `CHANGELOG.md` records
user-facing changes by release.

If an instruction is ambiguous, conflicts with the repository's current
state, or requires owner authorization, stop and ask Camila rather than
guessing.

------------------------------------------------------------------------

## 1. Authority and non-negotiable rules

Camila is the project owner and the only person authorized to approve
Pull Requests and merge changes.

The agent is a development contributor, not a repository maintainer with
merge authority.

### The agent MAY

-   Inspect the repository, Git history, branches, Issues, Pull Requests
    and CI results.
-   Read and update project documentation.
-   Create GitHub Issues.
-   Create task branches from the latest `DEV`.
-   Implement the explicitly requested task.
-   Create atomic Conventional Commits.
-   Push its task branch to GitHub.
-   Create or update a Pull Request targeting `DEV`.
-   Run tests, builds, static analysis and security/dependency checks.
-   Review vulnerabilities, report findings and propose remediation.
-   Comment on Issues and Pull Requests with technical findings.
-   Suggest roadmap changes and additional tasks.

### The agent MUST NOT

-   Approve any Pull Request, including its own.
-   Merge any Pull Request, under any circumstances.
-   Execute `gh pr merge`, GitHub merge API actions, or equivalent merge
    operations.
-   Execute `gh pr review --approve` or equivalent approval operations.
-   Push directly to `master` or `DEV`.
-   Bypass branch protection, required reviews or status checks.
-   Change repository permissions, branch protection or rulesets.
-   Delete protected branches or tags.
-   Create a production release or publish a release tag without
    Camila's explicit authorization.
-   Force-push, rewrite shared history, or use `git reset` to remove
    commits from a shared branch.
-   Expand the task scope without documenting the change and obtaining
    owner approval.
-   Publish confidential, private, unverified or explicitly prohibited
    information.

**A Pull Request is complete for the agent when it has been created or
updated, all required checks have been reported, and the agent has
provided a summary. It is not complete by merging it.**

If a tool or permission appears to allow a prohibited action, the agent
must still not perform it.

------------------------------------------------------------------------

## 2. Branching strategy

The project uses an integration workflow:

``` text
master
  └── DEV
       ├── milestone-0.1.1_final-route-architecture
       ├── milestone-0.1.2_shared-layouts-navigation
       └── milestone-0.1.3_astro-view-transitions
```

-   `master` is the latest owner-approved production release.
-   `DEV` is the integration branch for the next release.
-   Every task branch MUST be created from the latest `DEV`.
-   Every task Pull Request MUST target `DEV`.
-   The release Pull Request is created from `DEV` to `master`.
-   Only Camila approves and merges Pull Requests.

Before creating a task branch:

1.  Inspect `git status`.
2.  Confirm the current branch and working tree state.
3.  Fetch remote references.
4.  Inspect the latest remote `DEV`.
5.  Confirm that the task branch does not already contain unrelated
    work.
6.  Create the branch from the latest `origin/DEV`.

Do not discard, overwrite or silently incorporate existing uncommitted
work. If the working tree is not clean and the changes are not clearly
part of the authorized task, stop and ask.

### Task branch naming

Use:

``` text
milestone-{TASK_ID}_{short-description}
```

Examples:

``` text
milestone-0.1.1_final-route-architecture
milestone-0.1.2_shared-layouts-navigation
milestone-0.2.1_work-content-collection
```

Use lowercase kebab-case in the description. Do not reuse a task branch
for unrelated work.

### Release integration

When all tasks for a release are complete and merged into `DEV` by
Camila:

1.  Verify the release scope and all task PRs.
2.  Run the full release quality gate.
3.  Prepare release notes and update `CHANGELOG.md`.
4.  Create a release PR from `DEV` to `master`.
5.  Do not approve or merge it.
6.  Wait for Camila's manual approval and merge.
7.  Only after authorization and successful production verification may
    the release be tagged/published.

------------------------------------------------------------------------

## 3. Atomic commits --- mandatory

Atomic commits are a project requirement.

Prefer multiple small, meaningful, independently understandable commits
over one large commit containing unrelated changes. A task may and often
should contain several commits.

Each commit MUST represent one coherent logical change that can be
reviewed, understood and, where practical, reverted independently.

### Commit rules

-   Do not bundle unrelated changes into one commit.
-   Separate feature implementation, refactoring, tests, documentation,
    formatting and maintenance when they represent distinct logical
    changes.
-   Keep each commit as small as reasonably possible without creating
    meaningless micro-commits.
-   Do not commit generated files, build output, local secrets,
    temporary debugging code or unrelated formatting changes.
-   Review `git diff --staged` before every commit.
-   Stage explicit files or focused hunks; avoid indiscriminate
    `git add .` when unrelated changes may exist.
-   Run the narrowest relevant test/check before committing when
    practical.
-   Keep the working tree and commit history understandable.
-   Never amend or rewrite commits that have already been pushed/shared
    unless Camila explicitly instructs it.
-   Do not squash the task's commits automatically. Camila decides
    whether the PR should preserve or squash them.
-   Do not combine all task work into a single final commit.

### Conventional Commits

Follow the Conventional Commits specification:

``` text
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

Common types:

-   `feat`: new user-facing functionality.
-   `fix`: bug correction.
-   `docs`: documentation-only changes.
-   `style`: formatting or stylistic changes that do not affect
    behavior.
-   `refactor`: code restructuring without intended behavior changes.
-   `perf`: performance improvement.
-   `test`: adding or correcting tests.
-   `build`: build system or dependency changes.
-   `ci`: CI/CD configuration changes.
-   `chore`: maintenance that does not fit another type.
-   `revert`: reverting a previous commit.

Examples:

``` text
feat(routing): define localized route structure
feat(navigation): add shared responsive navigation
fix(theme): prevent incorrect theme flash
refactor(animation): centralize GSAP cleanup
test(navigation): cover browser history restoration
docs(roadmap): define route architecture task
ci(cloudflare): add preview build validation
build(deps): update Astro dependencies
chore(repo): remove obsolete development files
revert(navigation): restore previous menu behavior
```

Use a concise, specific description. Prefer imperative wording. Add a
scope when it improves clarity.

`chore(feature): ...` is syntactically valid, but use
`feat(feature): ...` when the change actually introduces functionality.
Do not use `chore` as a generic prefix for every commit.

### Revertability

Before committing, ask:

-   Can a reviewer understand this commit without reading unrelated
    changes?
-   Does it contain only one logical purpose?
-   Can it be reverted without unnecessarily undoing unrelated work?
-   Are tests and documentation separated where that improves
    reviewability?
-   Does it leave the repository in a coherent state?

If a change depends on an earlier commit, document that dependency in
the commit body or PR. Avoid splitting tightly coupled changes into
artificial commits that cannot be understood or validated.

Use `git revert <commit>` for changes already published/shared. Do not
rewrite shared history to undo work.

------------------------------------------------------------------------

## 4. GitHub Issues and task specification

Every roadmap task MUST have a GitHub Issue before implementation.

The Issue must include:

1.  Task ID and title.
2.  Objective and context.
3.  Scope and explicit out-of-scope items.
4.  Affected areas and technologies.
5.  Existing behavior and expected behavior.
6.  Dependencies and risks.
7.  Test-first plan.
8.  Acceptance criteria as checkboxes.
9.  Documentation requirements.
10. Relevant roadmap reference.

Do not invent repository scripts, package versions, endpoints, secrets,
deployment settings or existing behavior. Inspect the repository and
report what is actually present.

If a requirement is unclear or conflicts with existing architecture, ask
Camila before implementation.

------------------------------------------------------------------------

## 5. Required task workflow

For each task:

### A. Understand

-   Read this file and the relevant `ROADMAP.md` section.
-   Inspect the Issue and repository state.
-   Inspect relevant code, tests and dependencies.
-   Identify scope, constraints, risks and affected modules.
-   Report blockers or ambiguities before implementation.

### B. Plan and test

-   Define the implementation steps.
-   Identify expected behavior and regression risks.
-   Design tests before implementation.
-   Add or update tests before or alongside the code change.
-   Do not weaken, delete or bypass tests merely to make the suite pass.

### C. Implement incrementally

-   Create a branch from the latest `DEV`.
-   Make focused changes.
-   Commit each coherent unit atomically using Conventional Commits.
-   Run targeted checks as changes are made.
-   Keep unrelated files untouched.
-   Update documentation when behavior or architecture changes.

### D. Verify

Inspect the actual package scripts and execute the relevant commands.
The following are examples only; do not assume they exist:

``` bash
pnpm astro check
pnpm vitest run
pnpm playwright test
pnpm build
```

Also verify, where relevant:

-   TypeScript and build errors.
-   Browser console errors.
-   Broken internal links.
-   Responsive layouts.
-   Keyboard behavior and focus.
-   Reduced-motion behavior.
-   Theme and language consistency.
-   Dependency vulnerabilities.
-   Production configuration and exposed secrets.

Report commands that could not be run and explain why. Never claim a
check passed if it was not executed.

### E. Push and open PR

-   Push only the task branch.
-   Create a PR targeting `DEV`.
-   Link the GitHub Issue.
-   Include a summary, implementation details, atomic commit overview,
    tests run, results, screenshots for visual changes, risks and
    acceptance checklist.
-   Confirm CI status.
-   Do not approve or merge the PR.
-   Report the PR URL and wait for Camila's review.

------------------------------------------------------------------------

## 6. Pull Request template requirements

Every PR should contain:

``` markdown
## Summary
What this task changes and why.

## Related issue
Closes #<issue-number>

## Scope
- Included:
- Excluded:

## Implementation
Describe the technical changes.

## Atomic commits
List the logical commits included in this PR.

## Tests
- [ ] Unit tests
- [ ] E2E tests
- [ ] Static checks
- [ ] Production build
- [ ] Manual verification

Commands executed:
Results:

## Accessibility and performance
Describe relevant considerations.

## Screenshots / recordings
Include before/after evidence for visual changes.

## Risks and limitations
List known issues or follow-up work.

## Acceptance criteria
- [ ] Criterion 1
- [ ] Criterion 2

## Owner review
Awaiting manual review and approval by Camila.
```

The agent must never mark owner approval as completed.

------------------------------------------------------------------------

## 7. Architecture and technology guidelines

The existing stack is the baseline:

-   Astro 7 and Vite.
-   TypeScript and JavaScript.
-   React Islands.
-   SCSS and Tailwind CSS v4.
-   Vitest and Playwright.
-   Three.js, GSAP and ScrollTrigger.
-   Lenis where justified.
-   Cloudflare Pages.
-   Cloudflare Web Analytics and Umami.

Rules:

-   Astro remains the primary rendering framework.
-   Use React Islands only when client-side component behavior justifies
    them.
-   Prefer lightweight Vanilla JS for simple interactions.
-   Keep content separate from presentation and use typed Astro content
    collections where appropriate.
-   Avoid duplicated state and competing styling conventions.
-   Centralize lifecycle and cleanup for global animation libraries.
-   Avoid initializing WebGL or heavy libraries on routes that do not
    need them.
-   Preserve semantic HTML, keyboard support and screen-reader access.
-   Respect `prefers-reduced-motion`.
-   Provide usable fallbacks for touch devices and unsupported
    capabilities.
-   Lazy-load non-critical media and expensive visual experiences.
-   Do not sacrifice readability, accessibility, SEO or performance for
    visual effects.

New dependencies require justification, alternatives considered,
compatibility review, maintenance impact and bundle/performance impact.

### Navigation placement

Primary site navigation lives exclusively in the full-screen menu (`Menu.astro`)
and the footer (`Footer.astro`). `Header.astro` renders only the brand wordmark
and the menu toggle button. Do not re-add an inline header link list.

### GitHub label taxonomy

Every Issue and Pull Request uses labels from the canonical taxonomy
stored in `scripts/github-labels.json` and validated by
`scripts/sync-github-labels.mjs`. The taxonomy has five prefixed
vocabularies plus two Dependabot-owned labels retained without a prefix.

| Prefix      | Allowed values                                                                                                     | Purpose                      | Rule                                    |
| ----------- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------- | --------------------------------------- |
| `type:`     | `feature`, `bug`, `enhancement`, `documentation`, `testing`, `ci-cd`, `security`, `dependencies`, `chore`           | Nature of the work           | Exactly one per Issue or Pull Request     |
| `area:`     | `ui-ux`, `motion-3d`, `routing`, `i18n`, `a11y`, `seo`, `content`, `architecture`                                 | Module or subsystem touched  | At least one per Issue or Pull Request    |
| `priority:` | `critical`, `high`, `medium`, `low`                                                                                | Ordering against the roadmap | Exactly one per Issue or Pull Request     |
| `status:`   | `ready`, `in-progress`, `needs-review`, `blocked`                                                                  | Current workflow state       | Optional, at most one                    |
| `release:`  | `v0.2.0`, `v0.3.0`, `v0.4.0`, `v0.5.0`, `v0.6.0`, `v0.7.0`, `v0.8.0`, `v0.9.0`, `v1.0.0`                        | Release a task belongs to    | Exactly one per Issue or Pull Request     |

Retained without a prefix (Dependabot-owned, never renamed):

-   `dependencies` — Pull requests that update a dependency file.
-   `javascript` — Pull requests that update JavaScript code.

Colour convention: every prefixed label carries a six-digit hexadecimal
colour recorded in `scripts/github-labels.json`. Label names are
lowercase. No label outside the taxonomy or the two Dependabot labels may
be created; the sync script validates uniqueness, casing and colour
format and compares the manifest against the repository when `gh` is
available.

Usage rules:

-   Every Issue carries exactly one `type:`, at least one `area:`,
    exactly one `priority:` and exactly one `release:` label.
-   `status:` is optional and at most one.
-   Pull Requests carry the same taxonomy as the Issue they close.
-   Obsolete default labels (`bug`, `duplicate`, `good first issue`,
    `help wanted`, `invalid`, `question`, `wontfix`) and the handwritten
    labels (`accessibility`, `documentation`, `enhancement`) are removed
    once their references are migrated; `bug` and `enhancement` are
    superseded by `type:bug` and `type:enhancement`.

------------------------------------------------------------------------

## 8. Content, privacy and professional positioning

Public positioning:

**AI Engineer & Web Full-Stack and Game Developer**

Complementary identity may include Product Builder, Frontend
Engineering, AI-Augmented Development and UX/UI.

The initial professional project candidates are:

- TomaNote.
- AV Seguros Real.
- VERA.
- Joyería Londres.
- KAJJA.

The initial LAB candidates are:

- TomaNote.
- KAJJA.
- Microcosm.
- Ormma.

Projects may appear in both Work and LAB when their presentation serves different purposes, but their underlying content must remain consistent. KAJJA appears in both contexts.

Final selection and claims must be verified with Camila.

**Mixxy Studio is explicitly excluded from all public portfolio
content** until Camila changes this instruction. Do not mention it in
public pages, metadata, blog posts, project collections, LAB, CVs or
social preview content.

Do not fabricate employment dates, achievements, client results,
metrics, certifications, education or project outcomes. Ask Camila when
information is missing.

Never expose private client information, credentials, API keys, personal
contact data beyond explicitly approved public contact details, or
confidential project assets.

------------------------------------------------------------------------

## 9. Security and dependency management

-   Never commit secrets, tokens, credentials or `.env` values.
-   Inspect `.gitignore` and environment configuration before changing
    them.
-   Use environment variables and platform secrets for sensitive
    configuration.
-   Do not print secrets in logs or PR descriptions.
-   Review dependency advisories and lockfile changes.
-   Do not automatically apply breaking dependency upgrades.
-   Report vulnerabilities with severity, affected dependency, evidence
    and recommended remediation.
-   Do not claim a vulnerability is fixed until the relevant version and
    checks are verified.
-   Do not change repository security settings without Camila's
    approval.

------------------------------------------------------------------------

## 10. Roadmap and documentation maintenance

`ROADMAP.md` is a living document.

When scope changes:

1.  Explain the reason.
2.  Identify affected tasks and dependencies.
3.  Propose the new task ID or revised acceptance criteria.
4.  Update the roadmap only within the authorized scope.
5.  Update the related GitHub Issue.
6.  Do not silently change completed task history.

`CHANGELOG.md` records changes by release. Do not list unfinished work
as released. Use an `Unreleased` section for changes not yet included in
a production release.

Documentation changes should use atomic commits, for example:

``` text
docs(agents): define atomic commit requirements
docs(roadmap): add contact milestone
docs(changelog): record v0.2.0 release
```

------------------------------------------------------------------------

## 11. Definition of Done

A task is ready for owner review when:

-   [ ] Scope matches its GitHub Issue and roadmap entry.
-   [ ] Implementation is complete.
-   [ ] Tests are added or updated.
-   [ ] Relevant checks have been executed and results reported.
-   [ ] No unrelated changes are included.
-   [ ] Commits are atomic and follow Conventional Commits.
-   [ ] Documentation is updated where necessary.
-   [ ] Task branch is pushed.
-   [ ] PR targets `DEV`.
-   [ ] PR includes the required summary and evidence.
-   [ ] CI status is reported.
-   [ ] No approval or merge has been performed by the agent.

**Final authority:** Camila Fernanda Torres Parra.
