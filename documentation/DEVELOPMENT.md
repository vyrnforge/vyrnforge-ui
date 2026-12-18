# Development

## Register an owner

Create the smallest relevant owner directory under `product/`. Use `component.json` for components, `pattern.json` for patterns and `unit.json` elsewhere. The ID matches the final directory. Record publication only for shipped or appropriately verified surfaces.

```json
{
  "id": "button",
  "publish": ["web", "react"]
}
```

Put each runtime surface in its corresponding facet. Web may expose a stylesheet alone. Put owner-local pure modules shared by multiple facets in `shared/`. Use a public Core capability for logic reused across owners. Author a contract, docs, examples and evidence alongside the implementation.

A documented example has a local `example.json` with an ID, title and the actual source for each adaptation. Documentation routes come from discovery and publication. Owner-local editorial metadata supplies grouping and presentation. Documentation-only patterns can present runnable recipes without adding a package export. An example adaptation may explicitly set `webCssRecipe: true` when it demonstrates an accepted Web stylesheet in a framework that has no authored runtime surface. This preserves a guide, not a framework package API; drafts cannot use this flag.

## Commands

| Purpose                       | Command                                                             |
| ----------------------------- | ------------------------------------------------------------------- |
| Inspect discovered owners     | `node tooling/cli.mjs discover`                                     |
| Inspect one owner graph       | `node tooling/cli.mjs graph --unit component:combobox --port react` |
| Review proposed exports       | `node tooling/cli.mjs exports --package react`                      |
| Write approved export changes | `node tooling/cli.mjs sync-exports --package react`                 |
| Generate and check tokens     | `pnpm generate:tokens` and `pnpm verify:tokens`                     |
| Build one package             | `pnpm exec nx run @vyrnforge/react:build`                           |
| Build documentation           | `pnpm build:docs`                                                   |
| Review local changes          | `pnpm impact:plan` and `pnpm check:changed`                         |

Use Button, Combobox, Collection Navigation, Icon, System Icons and Design Tokens as production references. The isolated tooling suite exercises discovery, multiple surfaces, draft exclusion, dependency traversal, package staging and generation with temporary fixtures.
