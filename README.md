# VyrnForge UI

VyrnForge UI provides canonical Web styling and behavior with idiomatic React, Angular, Vue and Custom Elements integrations. Core holds renderer-neutral contracts and capabilities. The system icon catalog is optional.

Install the locked workspace using the Node version in `.node-version` and the pnpm version in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm impact:plan
pnpm check:changed
```

Public entrypoints and runnable examples are available in the documentation application. Run `pnpm build:docs` and `node apps/docs/serve.mjs` to browse the local build.

- [Repository architecture](documentation/ARCHITECTURE.md)
- [Development and commands](documentation/DEVELOPMENT.md)
- [Quality and release checks](documentation/QUALITY.md)
- [Migration inventory and compatibility](documentation/MIGRATION.md)

The workspace packages remain private. The independently maintained [VyrnForge Graphics SDK](https://github.com/vyrnforge/vyrnforge-graphics) owns graphics engines and adapters.

<!-- CI admission benchmark: formatting-only documentation change. -->
