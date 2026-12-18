# VyrnForge repository guidance

Use [VyrnForge UI Architecture Standard v1.0](VyrnForge-UI-Architecture-Standard-v1.0.md) for repository and package architecture. The connected product contracts still guide component behavior, accessibility and design within that architecture. See [Architecture](documentation/ARCHITECTURE.md), [Development](documentation/DEVELOPMENT.md) and [Quality](documentation/QUALITY.md).

Author runtime implementations, contracts, examples, documentation and owner-level tests in the owning product unit. Use `component.json`, `pattern.json` or `unit.json` with a stable ID and explicit per-surface publication. Grouping directories are optional. Keep package metadata, native compiler configuration, distribution entrypoints and installed-consumer evidence in the package.

Respect the package dependency policy. Core is DOM-free, Web owns native behavior and CSS, and each framework port uses its own runtime. Use package entrypoints between owners. Keep the icon catalog optional. Preserve consumer exports and review any breaking change before export synchronization.

For new components or material component migrations, follow the [component delivery skill](.agents/skills/vyrnforge-component-delivery/SKILL.md) for contract and evidence gates. Apply this repository's v1.0 ownership and tooling commands when older excerpts differ. Require actual-size evidence and explicit visual acceptance before merging a redesign.

Use pnpm with the frozen workspace lockfile, Nx for scheduling, native compilers, Vitest and Playwright. Inspect the affected plan, run the appropriate evidence and report failures or unavailable checks explicitly. Follow the [CI/CD operating standard v2.0](documentation/CI-CD.md); never weaken admission or manual acceptance to meet a timing target.
