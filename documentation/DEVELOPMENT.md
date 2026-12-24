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

## React component workflow

Start with the [Button and Typography pilots](ARCHITECTURE.md#component-families-and-studio). Use the parts that apply to the component. A passive component such as Text needs no event feed. A presentation such as FAB can share its owner's recipe.

1. **Choose the owner.** Reuse an existing component or composition when it covers the use case. For a new family, add `family.json` alongside its member folders and choose a default component. Give each component its own manifest. Keep the navigation category and member purpose in its `docs/metadata.json`. Reserve central taxonomy membership for groups that still span separate owners.
2. **Implement the public contract.** Put native behavior and styling in Web and the React API in React. Share family-specific code only where members actually use it. Declare only supported surfaces in `publish` and preserve existing package imports.
3. **Connect Studio.** Declare each editable prop once in its inspector section in `studio/studio.json`. The compiler derives section keys and validates defaults and presets. Reuse an existing field contract or a family field before defining a local one. Use the same configuration for the live preview and generated JSX in `studio/react.tsx`. Keep conditional field rules there. Supply `studio/measurements.json` for inspectable parts. Use the shared docs shell and property editors.
4. **Review discovery and publication.** Inspect the owner graph and proposed exports with the commands below. Check that the documented route opens the intended family member. The build discovers React recipes and derives guide workspaces from the catalog. Dedicated review URLs still require explicit [Studio admission](../apps/docs/src/react/features/developer-studio/review-admission.mjs).
5. **Use the shared pipeline.** Inspect `pnpm impact:plan` and run the applicable checks with `pnpm check:changed`. The ownership graph and reverse dependencies drive the [CI plan](CI-CD.md). Reuse existing package build and generation tasks. Adding a component to an existing package should require no component-specific workflow or build script.

### Register an inspector section

This section combines an action family field with a shared interaction contract. Both the preview and generated JSX receive the resolved configuration. A component outside the Actions family should use its own family fields.

```json
{
  "schemaVersion": 1,
  "configuration": {
    "sections": [
      {
        "label": "Appearance",
        "fields": [{ "familyField": "variant" }]
      },
      {
        "label": "Interaction",
        "fields": [{ "contract": "interaction.disabled" }]
      }
    ]
  }
}
```

## Commands

| Purpose                       | Command                                                           |
| ----------------------------- | ----------------------------------------------------------------- |
| Inspect discovered owners     | `node tooling/cli.mjs discover`                                   |
| Inspect one owner graph       | `node tooling/cli.mjs graph --unit component:button --port react` |
| Review proposed exports       | `node tooling/cli.mjs exports --package react`                    |
| Write approved export changes | `node tooling/cli.mjs sync-exports --package react`               |
| Generate and check tokens     | `pnpm generate:tokens` and `pnpm verify:tokens`                   |
| Build one package             | `pnpm exec nx run @vyrnforge/react:build`                         |
| Build documentation           | `pnpm build:docs`                                                 |
| Review local changes          | `pnpm impact:plan` and `pnpm check:changed`                       |

The isolated tooling suite exercises discovery, multiple surfaces, draft exclusion, dependency traversal, package staging and generation with temporary fixtures.
