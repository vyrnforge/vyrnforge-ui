# CI/CD operating standard

PR admission is a stable required check (`pr-admission`). It checks architecture,
tokens, tooling, affected native builds/tests and built exports. Its Chromium
selection follows changed owners and reverse dependencies; package/global
changes use representative Button/Tabs smoke, not the entire browser matrix.
Documentation has a small route smoke and explicitly changed specs; broad/docs
changes also exercise the measured Insights regression. Pure Markdown changes
outside the product/docs trees have no browser run.

Main builds the validated documentation artifact, then the existing Pages
workflow deploys only the artifact for the still-current main revision. It does
not wait for cross-browser assurance.

Scheduled and release readiness run the complete static and packed-consumer
checks once. All five implementation ports and documentation run the full
three-engine browser suites independently from the same build artifact.
Release readiness retains the Changesets status check.

The pnpm store, Nx local task cache and Playwright browser binaries are cached;
no Nx Cloud usage is required. Cache keys include the frozen dependency lock
and platform. Cache misses still install and build normally. Never treat a
cache hit as evidence that an unselected test ran.

## Routine admission (target: under 30 seconds)

A published component's implementation-only TypeScript/Vue change can enter
the routine lane when the dependency graph resolves to exactly one framework
distribution (React, Angular, Vue or Elements). No product manifest, shared
contract, native/core source, app content, test or unknown input may change.

Routine admission retains architecture verification, the affected package's
native build, typecheck, lint and tests, product invariants, export verification and affected owner/dependent Chromium specs.
Unchanged tooling fixture tests, token generation checks, repository
browser-tooling tests and the docs app rebuild are not repeated in this lane. Main still builds docs, and scheduled/release assurance
still covers the complete repository.

Pure Markdown outside the product/docs trees retains graph validation and
Prettier checks but does not run unrelated token or tooling tests, restore
Nx artifacts or install browsers. Other changes retain the complete baseline.

The exact pinned Node binary and Corepack manager cache are restored before
dependency setup. Both versions are verified on every run. A dedicated,
non-required main-branch runtime-cache workflow warms Node, pnpm and Chromium
on dependency changes and weekly; it does not block Pages or run regression
tests. Nx admission cache restoration happens only when the plan contains Nx.

Chromium setup probes launch before installing system packages. Nx uses a
pinned local cache directory and stable database name so the GitHub archive
includes both artifacts and their index. Unrecognized artifacts never count
as hits. A missing cache executes the original tasks.

The service-level target is under 30 seconds for most routine warm-runner
changes. Broad changes, cold installs, slow affected browser suites and full
assurance are not subject to that promise. Record actual Actions elapsed time,
including setup and cleanup; never skip required checks to meet the target.

Run `pnpm impact:plan --admission --base main --head HEAD` to inspect CI scope,
`pnpm check:changed --admission --base main --head HEAD` for the stronger local
baseline plus the same scoped native/browser evidence,
and `pnpm validate:full` for all evidence. The latter needs browser binaries;
set `VF_DOCS_MEASURE=1` on a clean committed checkout for actual docs preview
measurements. Preview scope is component-owned code and selected Button/Tabs/Dialog
bundles; it is not a packed-release or private-history benchmark. Missing
scenarios are never inferred. Full library measurement is independent of CI.
