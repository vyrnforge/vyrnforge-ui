# VyrnForge Insights — internal application

Phase 05-A candidate, refs #1947. This directory owns consuming-application queries, navigation, presentation and local operating policy. It is not a package, public Docs route, second collector, or acceptance record.

## Architecture decision candidate

Use a separate local-first application, initially on Linux consistent with the existing owner CLI. Prefer React and the existing Web CSS foundation, root workspace toolchain and Nx application conventions; confirm exact public entrypoints before integrating shell and controls. No additional runtime dependency is required for the read boundary. Semantic tables and app-local visualizations are preferred over a new grid/chart runtime. No public documentation build or Pages integration.

The owner independently authenticates, confirms restricted repository visibility, retrieves the history ref, verifies its externally retained anchor and creates a self-contained private Git bundle following tooling/insights/HISTORY.md. No browser credential, remote proxy, capture workflow, write operation or new storage format. The owner-supplied bundle and anchor must remain outside this checkout; the app never discovers either from a browser request. Refresh means reopening newly owner-verified data, not collecting measurements. No live remote freshness assertion is possible offline.

The candidate server-side session reuses the pinned owner reader, complete existing history integrity verification, and report restoration. Query kinds, exact revision/comparison keys, attempt identities and cursors are bounded. Index kind membership can include a report containing a witness of another measurement kind; the actual stored report kind is preserved, not relabeled. List pages return metadata only; selected attempts return validated restored reports or distinct failure diagnostics. No missing observation becomes zero. All data stays in memory after retrieval by the existing disposable local reader; no new persistent cache. Session lifecycle is explicitly closed. No network listener is introduced in this slice.

Future UI transport (not implemented): bind loopback only, exact Host and same-origin request admission, no cross-origin access, no-store responses, no arbitrary paths or Git arguments, no third-party resources or telemetry. Expose only fixed read operations and presentation projections, not raw filesystem or arbitrary report URLs. Keep actual private data out of public artifacts, tests, logs and screenshots. Test hostile browser requests before real-data use.

## Validation and scope

Run the synthetic test target from a frozen, supported workspace: `pnpm exec nx run insights:test`. Tests use existing canonical synthetic history builders and validators, never the private repository. No owner report should be supplied to CI.

This is the first bounded implementation slice, not the dashboard. AppShell/SideNav, six functional views, actual-report integration, performance, visual, browser and accessibility checks, private refresh and formal acceptance remain open. No Phase 04 acceptance item is closed by this work. No Phase 06, remote deployment, package publication or capture dispatch authorized.
