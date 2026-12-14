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
Package tarball bytes and unpacked payload are distinct. The v1 bundle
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
