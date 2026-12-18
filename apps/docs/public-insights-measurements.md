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

## Current public documentation build measurements

The current Pages build measures the committed public source using the existing lexical collector and measures selected minified Web and React consumer scenarios using the existing bundle engine. The isolated temporary consumer contains copies of the already-built public workspace packages and existing frozen React DOM dependency closure. It performs no install, new production capture, private history access or raw report publication. This is a **documentation-build preview**, not a clean independently replayed packed npm release measurement. The source and bundle sections identify their basis and exact revision. React is externalized in React scenarios; retained React DOM and other inputs contribute where imported. A successful CI build requires positive Button lexical SLOC, React root/subpath JS gzip and Web stylesheet gzip witnesses. Individual unavailable scenarios remain unavailable. No historical comparison or package distribution size is inferred from this preview. Owner-reviewed historical and packed distribution summaries retain their separate provenance. The docs Nx build includes the Git revision and measurement inputs in its cache identity; dirty local builds fall back to reviewed data.

## Component Intelligence redesign — adoption overview

The initial adoption workspace uses integration, import-scenario and output-format controls in React, with a script-free compatible default comparison in Native Web. Comparison uses only one validated public bundle section and matching component, integration, exports, selection, CSS and peer policy; the existing v1/v2 contract admits version-1 minified scenarios. JavaScript and CSS are separate. No inferred incremental savings or compressed module attribution. Exact fixture imports, broader scenarios, dependency/source composition, full Native interaction parity, historical trends and quality evidence remain follow-up gates, not completed Phase 05 scope.

## Public schema v3 (candidate)

V3 preserves exact allowlisted fixture imports/stylesheets, scenario identity and minification, and admitted compound, peer-included, combined and foundation scenarios. Native/React documentation previews stage the frozen public workspace dependencies without network resolution. Bundle contribution groups use raw emitted JavaScript/CSS input attribution from the canonical engine; package groups, fixture overhead, generic other retained inputs and unattributed remainder reconcile to output totals. No module paths or unknown package names are published. Source ownership breakdown uses the existing canonical exclusive surface and role aggregation; each dimension reconciles independently to owner totals and is not additive across dimensions. V1/V2 remain readable without inferring missing fields. Owner-reviewed packed/history data retain their distinct provenance; no new private access or capture.

The analytical workspace exposes seven anchored sections. Both React and Native Web use a shared scenario identity, selection, comparison and formatting model. React uses public VyrnForge controls; Native Web progressively enhances its measured static HTML with the same selection rules. The Native fallback preserves all observed rows and formats. Retained contribution groups and source breakdowns are intentionally exclusive; historical source comparisons appear only from approved snapshots. A missing quality result remains explicitly unavailable. Protected and rendered validation is required before deployment.

15 Dec 2026 visual correction: Insights is a dedicated analytical mode of the existing component Studio, not a narrow playground report. Playground state remains mounted; specimen and inspector are excluded from the active analytics layout and keyboard order. Shared token-driven documentation composition gives fixture controls, measured KPIs, paired zero-based comparison bars and the exact benchmark entry an intentional reading sequence. No new public chart component or global palette override; shared semantics and Native Web static rendering are preserved. Visual approval and protected CI required for this revised candidate.

The secondary Library Insights explorer uses the same public section to show measured owner coverage, measured fixture counts, exclusive SLOC and selected integration observations. Filters preserve fixture identity and exact output formats. Links are admitted from emitted documentation routes, not declaration coverage. Combined and foundation fixtures remain separate observations; they are never summed into component costs.

The cross-integration documentation preview builds the existing Angular, Vue and Custom Elements workspace outputs through Nx and uses the same canonical consumer engine. Angular APF measurements are pre-linker import fixtures, not application builds. Required Angular Button, Vue Button and Elements Tabs witnesses distinguish actual available measurements from declarations. The isolated stage includes the frozen Angular tslib dependency, but not a peer-included Angular/Vue closure; those scenarios remain explicitly missing pending compatible packed evidence. No registry install or private history access is introduced.

Visual correction also resolves private Studio selection/surface roles to canonical theme roles only in analytics mode. The same token-driven comparison language is used for Library Insights. Existing native picker behavior and public defaults are retained; broad visual refresh is a separate governed foundation effort, not a side effect of the documentation redesign.

## Architecture v1 CI preview

The opt-in `VF_DOCS_MEASURE=1` build uses a bounded preview of the clean
checkout: component-owned implementation lexical counts and representative
Button/Tabs/Dialog import fixtures measured from built workspace outputs.
It does not recreate historical collectors or claim complete repository-wide
source or consumer-scenario coverage. Angular/Vue peer-included scenarios
remain missing; reviewed distribution/history sections retain their provenance.
The normal local docs build reads the reviewed summary only.
