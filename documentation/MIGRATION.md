# Architecture v1.0 migration

## Baseline

The inspected main revision was `639b1704`. The worktree already contained the standalone tooling files, 207 tracked deletions, 14 modified tracked files and 13 untracked tooling files. Package build, docs and validation targets still referred to deleted historical scripts. The public package manifests declared 386 export keys across seven private rebuild packages. Discovery found 63 component manifests, nine patterns and two existing Core capabilities. The initial tooling tests passed 19 of 23 before the Vue and CSS parsers were linked.

The [approved standard](../VyrnForge-UI-Architecture-Standard-v1.0.md) governs this migration. The supplied ZIP matched the extracted tooling code and test inputs before adaptation. User-authored Icon CSS and metadata edits were carried into the Icon foundation. The [Changed Files Manifest](migration-files.tsv) compares the delivery worktree with that revision, including the changes already present at entry. The supplied standard and archive are marked as inputs.

## Ownership and disposition

| Area              | Disposition                                                                                                                                                                                                                                          |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component sources | Retained authored implementations and evidence. Migrated manifests, source imports and owner-local presentation metadata.                                                                                                                            |
| Core capabilities | Admitted Collection Navigation and Typeahead Matching through owner manifests and native Core compilation.                                                                                                                                           |
| Icon              | Relocated the shared contract and all renderer facets to the Icon foundation. Moved 101 existing artwork definitions into the System Icons catalog and generated its exports and barrels.                                                            |
| Tokens and themes | Relocated the reference values and typed token compiler to Design Tokens. Preserved generated CSS, typed defaults, system color-scheme handling and custom theme authoring.                                                                          |
| Patterns          | Migrated nine owner manifests and kept executable docs recipes, including Settings Navigation's cross-owner example.                                                                                                                                 |
| Documentation     | Reused the Native Web and React site and Studio renderers. Discovery supplies publication, relationships, examples and owner-local taxonomy. References and previously reviewed Insights data still render.                                          |
| Tooling           | Replaced the historical Product Graph, projection, affected-planning and CI admission workflows with the supplied tooling, native package adapters and Nx. Kept browser fixture, accessibility and SSR test infrastructure that still has consumers. |
| CI                | Replaced duplicate validation lanes and admission receipts with affected PR validation and a reusable full validation job. Pages consumes the artifact from a successful current Main Validation run.                                                |

## Inventory

**Components (62)** ? Accordion, Alert, Alert Dialog, App Shell, Avatar, Backdrop, Badge, Button, Carousel, Checkbox, Chip, Code, Color Picker, Combobox, Context Menu, Dialog, Disclosure, Divider, Drawer, File Input, File Uploader, Image, Input, Kbd, Layout, Link, List, Listbox, Menu, Menubar, Multi Select, Native Select, Number Field, OTP Field, Pagination, Password Field, Popover, Preview Card, Progress, Radio, Range Slider, Rating, Search Field, Segmented Control, Select, Side Nav, Skeleton, Slider, Split Button, Split Panel, Status Indicator, Switch, Tabs, Tag Group, Text, Text Field, Textarea, Toast, Toggle Button, Toggle Group, Toolbar and Tooltip.

**Capabilities and foundations** ? Collection Navigation, Typeahead Matching, Design Tokens and Icon. Icon retains the component-facing documentation route and framework renderer APIs.

**Patterns (9)** ? Banner, Button Group, Checkbox Group, Empty State, Feedback Composition, Inline Feedback, Loading, Radio Group and Settings Navigation.

**Catalog** ? System Icons, with 101 renderer-neutral assets. Discovery found 190 example manifests.

| Package  | Published owner surfaces | Export keys |
| -------- | -----------------------: | ----------: |
| Core     |                        3 |           4 |
| Web      |                       64 |          80 |
| Icons    |                        1 |         204 |
| Elements |                       36 |          37 |
| React    |                       64 |          65 |
| Angular  |                       48 |          50 |
| Vue      |                       48 |          49 |

## Public compatibility

All 386 prior export keys retain their prior targets and conditions. The migration adds 103 keys for a total of 489.

| Existing consumer import                                  | v1.0 mapping                                                                                                        |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `@vyrnforge/web/icon`                                     | Existing entrypoint re-exports the shared contract. Renderer-neutral consumers may also use `@vyrnforge/core/icon`. |
| `@vyrnforge/icons`                                        | Existing root catalog barrel. The new catalog entry is `@vyrnforge/icons/system-icons`.                             |
| `@vyrnforge/icons/arrow-left` and other flat icon imports | Existing granular imports remain supported. New code may use `@vyrnforge/icons/system-icons/arrow-left`.            |
| Component and Web stylesheet subpaths                     | Existing package paths and conditions are retained.                                                                 |

Vue's Dialog entrypoint also exports the root contract helpers used by Alert Dialog and Drawer after conversion to package-subpath imports. The export-map comparison establishes entrypoint compatibility. Package and browser checks provide behavioral evidence.

## Verification and remaining work

| Check                                                     | Local result                                                                                                                                                                                                                                              |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frozen pnpm install                                       | Passed with the tooling parsers and the Core-backed catalog linked                                                                                                                                                                                        |
| Architecture, dependencies, token drift and built exports | Passed. The checker found zero policy violations, unresolved imports, stale exports or missing owner test files. It verified 1,391 built export targets.                                                                                                  |
| Static and unit validation                                | `pnpm check` passed 33 Nx tasks. The standalone tooling suite passed 24 tests. A separate Vitest run passed 434 tests across 129 files.                                                                                                                   |
| Native builds and documentation                           | All seven packages built, including Angular partial-Ivy. Native Web and React documentation passed artifact checks. The Native Web build reported 63 component-facing entries, 9 patterns and 40 showcases.                                               |
| Packed installation                                       | All seven tarballs installed together in a clean consumer. Public imports, declaration checking, the React SSR smoke and an isolated single-icon browser bundle passed.                                                                                   |
| Focused Chromium                                          | Icon semantics passed across Web, React, Angular, Vue and Elements. Selected Button, Combobox and docs checks passed, including RTL, forced colors, native routes and theme switching.                                                                    |
| Button screenshot                                         | The tracked Chromium reference differs from this Windows rendering by 9,262 pixels. Re-running the check with the original `639b1704` HTML and styles produced a PNG with the same SHA-256 as the migrated rendering. The tracked reference was retained. |
| Workflow files                                            | YAML parsed locally. Actions workflows and hosting promotion require an actual GitHub run.                                                                                                                                                                |

The uncached local Nx run for the seven package build targets took 14.7 seconds. Two cold runs of the 33-task repository check took 2 minutes 14 seconds and 1 minute 26 seconds. A representative React Button edit selected React and its docs consumer, with Angular, Vue and Elements outside that plan. Two planner measurements were 8.6 and 12.3 seconds. Comparative GitHub Actions timing and the 30?60 second routine target remain unverified.

The complete Firefox and WebKit matrix, full hydration coverage, manual assistive-technology review and GitHub integration evidence remain open. Package ownership still includes existing Web theme integration and shared package CSS. Generated defaults derive from the design-token owner. Current Insights pages consume reviewed measurements. The former live build-time capture and private snapshot ingestion pipeline were retired. Release readiness requires the outstanding browser and CI evidence.

## PR readiness review

The independent review of initial migration commit `dc5cc3dc` reproduced the following against a clean Linux checkout:

- Frozen pnpm installation, architecture verification, token drift checks, and all 33 native Nx targets passed.
- All 386 baseline export keys retain their targets and condition values; 103 new keys bring the total to 489. All 1,391 built export targets exist.
- Clean installation of the seven packed packages, the public import and type smoke tests, React SSR and single-icon bundle passed.
- The omitted owner-local/shared Vitest projects passed 72 tests across 18 files. They now run in normal scoped and broad validation.
- Restored 13 still-relevant documentation regression files under the docs application rather than reviving deleted tooling. All 67 restored tests passed after correcting the Icon owner path and the CSS-only Layout guide regression. The retired property-inventory test is not restored because its implementing inventory/report pipeline was removed; it must not be cited as passing evidence.
- Added explicit CSS-only recipe acceptance without admitting draft runtime surfaces, regression tests for shared evidence planning, and corrected Nx cache inputs for relocated foundations, examples and test support.
- Repaired formatting in the changed Markdown files. The original architecture standard remains the canonical authority.
- The PR admission workflow now selects comprehensive packed-consumer and cross-engine browser validation for repository-wide changes. Small scoped changes retain affected-project validation.

The local Nx execution required disabling its daemon and plugin isolation in the restricted review sandbox. Hosted Actions, complete browser evidence and human accessibility/visual acceptance remain pending; opening a PR does not mean release or merge approval.
