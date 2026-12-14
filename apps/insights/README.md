# VyrnForge Insights — internal application

Phase 05-A/B candidate, refs #1947. This directory owns consuming-application queries, navigation, presentation and local operating policy. It is not a package, public Docs route, second collector, or acceptance record.

## Architecture

Separate local-first React application, initially on Linux consistent with the existing owner CLI. Reuses public React shell, navigation, controls, layout and skeleton entrypoints, canonical Web styles, root esbuild/TypeScript/Nx toolchain and native semantic tables. No new runtime dependency, chart/grid runtime or public deployment. Six views project selected validated stored attempts; no interpolation or synthetic production values.

The owner independently authenticates, confirms restricted repository visibility, retrieves the history ref, verifies its externally retained anchor and creates a self-contained private Git bundle following tooling/insights/HISTORY.md. The bundle and anchor stay outside the source checkout. No browser GitHub credentials, remote proxy, capture workflow, write operation or new storage format. Reload re-queries pinned data; refreshing the underlying history requires restarting with a newly owner-verified bundle. Remote freshness cannot be asserted offline.

The server-side session reuses the pinned owner reader, complete existing history integrity verification, and report restoration. Index kind membership can include reports containing witnesses of another kind; actual stored kind is preserved. Fixed loopback-only HTTP, exact Host and same-origin admission, ephemeral 256-bit local access code (owner interactive terminal only, held in browser memory), no-store responses, restricted CSP, no cross-origin access or arbitrary path, Git arguments, raw report endpoint, third-party resources or telemetry. Do not expose the listener through a proxy, tunnel or port forwarding. Local same-user compromise is outside this boundary.

## Candidate local operation (after validation)

1. Use the supported frozen workspace and independently verified owner-only bundle per tooling/insights/HISTORY.md.
2. Run `pnpm exec nx run insights:build`.
3. On Linux in an interactive local terminal, run `node apps/insights/serve.mjs /absolute/private/history.bundle <externally-retained-history-anchor>` (substitute the actual locally retained anchor; never paste it into issues or logs).
4. Open the printed loopback URL and enter the one-session access code. Select a stored report; use kind, exact revision or exact base/head queries. Use the evidence view for unavailable or failed observations. Lock clears browser application state; stop the local server when done.
5. To refresh history, close the server, independently retrieve and verify a new bundle, then reopen. Never launch production sessions in CI.

## Validation and scope

Synthetic tests: `pnpm exec nx run insights:test`. Synthetic Chromium/axe smoke (after installing the workspace-pinned Playwright Chromium runtime): `pnpm exec nx run insights:browser`. This target uses only generated synthetic history, never the owner bundle. Type check/build: `pnpm exec nx run insights:build`. No private report should be supplied to public CI. Real owner report integration, historical compatibility, private refresh workflow, browser/keyboard/AT, responsive visual verification, measured performance, governance and formal acceptance remain open. No Phase 04 acceptance item is closed. No Phase 06, remote deployment, package publication or capture dispatch authorized.
