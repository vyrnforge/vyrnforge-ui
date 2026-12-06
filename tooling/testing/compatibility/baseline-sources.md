# Compatibility baseline sources

This repository file records why the implementation baselines in `support-status.json` were selected. It is evidence for the selection, not a second compatibility source of truth.

Selected 2026-10-19 baseline:

- Node.js 24 is the authoring/runtime LTS line used by CI.
- TypeScript 6.0.x is the authoring compiler line because Angular 22 requires `>=6.0.0 <6.1.0` and the selected TypeScript ESLint toolchain supports that compiler range.
- React targets the current stable 19.3 line.
- Angular targets the actively supported 22.x line.
- Vue targets the current stable 3.5 line; 3.6 is not selected while it remains pre-release.
- Original browser engine validation pin: Playwright 1.64.1, Chromium 156.0.8078.4, Firefox 157.0, and WebKit 27.2.
- Toolchain refresh candidate (#1638, 2026-12-03): the frozen-lockfile Playwright 1.65.1 manifest (diagnostic run 47070203718) records Chromium 159.0.8154.6, Firefox 159.0, and WebKit 27.2. ESLint 10.16.0 and typescript-eslint 8.74.0 match the root pins; compiler and framework baseline lines are unchanged. Acceptance requires the selected protected validation; no wider compatibility claim.

- 2026-12-05 #1633 corrective candidate: cross-engine assurance 47526321686 exposed Firefox accessibility scanner crashes. Controlled diagnostic 47529400089 reproduced four scanner crashes with Playwright 1.65.1 under both Axe 4.14.0 and 4.14.1, and none with Playwright 1.64.1. Restore only the prior browser toolchain pin, retaining Axe 4.14.1 and all other development dependencies. Menu and Dialog focus failures reproduced under both pins and require separate evidence correction. Renew full cross-engine validation before acceptance; this does not assert broader support.

These values are implementation and validation baselines only. They do not claim shipped compatibility, component maturity, or release support; those claims require owner-local evidence and release policy.
