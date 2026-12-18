# CI/CD operating standard v2.0

VyrnForge uses one required check, `pr-admission`. The product ownership and
reverse dependency graph determine validation; unrecognized, deleted, or
incompletely analyzed inputs never enter a fast lane. GitHub Actions orchestrates
the plan; `tooling/quality.mjs` and `tooling/admission/` own the execution policy.

## Admission rules

- **Lightweight (5–15s target):** existing root README/CHANGELOG only; graph,
  publication/evidence integrity, Prettier and relative inline references.
- **Targeted artwork (10–30s target):** existing literal-only icon artwork;
  graph, icon package build/lint/catalog tests and built export verification.
- **Targeted component (15–30s target):** published leaf framework implementation
  with one affected port; architecture, authored TS lint, native build/lint/typecheck/test,
  product invariants, built exports and owner/dependent Chromium specs.
- **Extended (30–180s or longer):** shared contracts, Web/CSS, tokens, docs app,
  package-level, policy, mixed or unknown changes; baseline token/tooling checks,
  affected native projects, shared evidence, exports and applicable browsers.

Icon artwork uses a conservative literal factory recognizer in both the base and
head; shared helpers, new assets, dynamic code, renames or missing base evidence
use the regular impact graph. Artwork-only admission never grants visual
acceptance. Non-allowlisted Markdown that may govern the repository is extended.
Documentation app content runs the docs build and selected route smoke/direct
specs; there is not yet an authoritative docs route dependency graph.

Package manifests, owner manifests, lockfiles, and packaging/projection inputs
escalate to full native build and packed-consumer evidence. Dependency changes
also run a high-severity advisory audit before native checks. Manifest formatting
and metadata-only package edits retain packed consumer evidence; changed
dependency declarations, lockfiles, workspace configuration and patches trigger
the audit. An unreadable or missing manifest revision escalates. Missing exact
browser witnesses fall
back to the complete affected port; mixed global/owner edits retain known owner
witnesses in addition to representative cross-port smoke.

## Execution and evidence

Architecture/export-plan verification and scope selection use the same graph
within each CLI invocation. The workflow checks preflight before restoring Nx
or browser caches. The CLI executes baseline checks, native build and lint
commands, then any packed-consumer check in isolation, then independent built-
evidence lanes: library port browsers remain serial (shared fixture directory);
product tests, export checks and documentation browsers run in the other lane.
Docs uses a separate
server port. All launched commands settle, and any failure fails admission.
No required dependency build is omitted. Authored TS lint uses an explicit
owner-only config, so existing repository-wide legacy lint remains stable;
changed implementation files must satisfy the stronger rules. This does not yet implement compiler-
level partial emission; Nx still reuses complete native package artifacts.

`pr-admission` records the selected lane, affected owners/packages, fallback
ports and per-command outcome and elapsed time in the Actions summary. Timings
are validation execution excluding runner setup/cleanup; compare with total
hosted job elapsed for SLO assessment. Never report cache restoration alone as
test success.

The exact pinned runtime, pnpm store, indexed Nx tasks and browser binaries are
cached. Main runtime warming does not block deployment. Assurance browser jobs
consume the single validated build artifact and do not restore unused Nx caches.

## Compliance and assurance

The gates retain native semantics, keyboard/focus, accessible labeling,
applicable WAI-ARIA and WCAG 2.2 AA owner evidence, SSR/hydration where supported,
theme/RTL and responsive behavior as required by the product contract. Actual-
size visual acceptance and manual accessibility evidence remain mandatory for
material changes where applicable; automated tests alone are not certification.

PRs use applicable Chromium evidence; large package/global changes use cross-
port representative smoke plus any known changed owner witnesses. Scheduled and
release readiness independently run the full native, packed-consumer and
Chromium/Firefox/WebKit matrix, including documentation. Release readiness also
checks Changesets. Scheduled and release assurance also run a separate advisory
audit at the high-severity threshold, so new advisories are detected without
preventing browser evidence collection. Built export checks confirm targets exist, not complete
source-signature compatibility; breaking API changes still require explicit
review.

Main validates and builds the current documentation artifact, and Pages deploys
only the still-current main revision. Deployment does not wait for scheduled
assurance. Keep rebuilding on main until the revision-aware deployment guard
can safely handle commits that do not change app content.

## Operating targets

Assess 95% of eligible warm lightweight changes at 15s or less, and 90% of
eligible warm routine component changes at 30s or less. Shared-capability
changes target 60s when the impact is narrow. Cold caches, slow browser suites,
large dependency changes and extended assurance have no such guarantee. These
are goals, not measured compliance. More representative baseline samples and
compiler-level incrementality are required before making an SLO claim.

## Local reproduction

- `pnpm impact:plan --admission --base main --head HEAD`: selected plan.
- `pnpm check:changed --admission --base main --head HEAD`: same admission
  policy and execution locally, with `--evidence path.json` for records.
- `pnpm check:changed`: stronger local baseline and complete affected browsers.
- `pnpm validate:full`: complete standalone evidence; install all browser
  engines and set `VF_DOCS_MEASURE=1` on a clean committed checkout for actual
  documentation-preview measurements.

Preview Insights covers component-owned code and representative Button, Tabs
and Dialog bundles; it is not a packed-release or historical benchmark. Missing
scenarios are never inferred.
