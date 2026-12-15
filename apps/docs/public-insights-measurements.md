# Public Insights measurement publication

The public website reads only the optional reviewed JSON file
`documentation/site/public-insights-measurements.json`. It never reads the
restricted history repository, a raw report, a bundle, credentials or environment
variables. Without the file, measurements are explicitly unavailable. Catalog
declarations continue to be generated from the public Product Graph.

## Owner-local preparation (no capture or remote write)

Follow the existing restricted owner retrieval and retained-anchor procedures in
`tooling/insights/HISTORY.md`. Use the supported frozen Linux workspace and
owner-only bundle/output directory. Select one stored attempt for each desired
kind (source, distribution, consumerBundle, change); selection is explicit,
not a "latest" guess.

```sh
node apps/docs/prepare-public-insights.mjs /absolute/private/history.bundle <retained-anchor> /absolute/private/public-summary.json <source-attempt> <distribution-attempt> <bundle-attempt> <change-attempt>
```

Omit attempt arguments for kinds that should remain unavailable. The command
restores and validates selected immutable reports, emits only the bounded
public schema and writes a new owner-only file outside the checkout. It does
not log the contents, publish or collect anything. Inspect the result locally,
confirm that each public source revision belongs to the public source repository
and approve the exact numbers/coverage/scenarios before adding ONLY that reviewed
summary as the file above through a normal protected PR. Do not commit the input
bundle, raw reports, anchor, attempt IDs, logs or local command history.

Source subtotals preserve partial coverage; authored bytes are not bundle size.
Package tarball bytes and unpacked payload are distinct. The bundle
projection intentionally selects minified single-component scenarios with
external or inapplicable peers; excludes combined, compound, nonminified and
peer-included scenarios. JS/CSS raw/gzip/Brotli measures remain separate and
per-emitted-file compression totals are not a combined transfer estimate.
Historical source SLOC is shown only for a compatible measured comparison
stored by the canonical change collector. Different revisions are shown
independently, not joined into a single latest release. No interpolated trends
or internal failure evidence. The checked-in summary is a reviewed public
snapshot, not a remote freshness claim.

Future extensions require deliberate schema/visibility review. Internal
dashboard hosting, storage migrations and new measurement captures are out of scope.

## Component Insights (schema v2)

The exporter now emits schema v2. The build still accepts reviewed v1 summaries; their component source/history fields remain unavailable rather than inferred. V2 adds only canonical admitted-source aggregates keyed by public component identity and lexical comparisons from the stored owner-specific comparison scope. These are not package totals, dependent exposure, or a sum of bundle scenarios. Global unknown classification and incomplete line/byte coverage remain visible. A component absent from a measurement is unavailable, not zero. All measurements still require owner review before publication; neither schema imports raw records into Pages.

Component documentation reuses this same summary and public Product Graph declarations. The React Developer Studio tab follows the active public component owner, including family switches; Native Web presents equivalent HTML-first information. Guide-only patterns do not inherit a component's measurements. Library-level totals and cross-component comparisons remain at the shared Insights destination.
