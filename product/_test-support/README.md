# Product test support

This directory contains repository-private support shared by multiple product ownership slices. It is not generic repository tooling and must not be imported by public package source code.

- `native-controls/` owns shared native-control conformance semantics, fixture adapters, and SSR/browser test registration used by product and package evidence.
- `accessibility/` owns product accessibility classification and reporting rules.
- `performance/` owns a representative public browser bundle diagnostic. The schema-1 snapshot is historical and not comparable to the current schema-2 capture. After building the public packages, run `node product/_test-support/performance/measure-representative-bundles.mjs --capture`. It measures the same named export through public root/subpath imports and resolved public Web CSS, including React conditional browser CSS. The diagnostic is not a release budget or CI timing gate; fresh captures require review before any budget is introduced.

Owner-scoped support may depend on generic repository testing mechanisms, but generic `tooling/` must not encode these product concepts or depend on this directory.

- `types/` contains compile-only assertions for closed, shared semantic literal unions. Product conformance imports these assertions; per-package native API usage and entrypoint resolution remain independent compiler evidence.
