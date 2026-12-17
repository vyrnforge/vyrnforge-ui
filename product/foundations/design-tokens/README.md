# Design tokens

`source.mjs` owns the semantic reference values, runtime token definitions and theme overrides. The model resolves typed references and aliases. The generator emits canonical CSS and typed theme defaults from this source.

Run `pnpm generate:tokens` after changing definitions, then run `pnpm verify:tokens`. The Web package exposes `@vyrnforge/web/styles/tokens.css` and `@vyrnforge/web/theme`. The light, dark and system scopes and typed custom-theme authoring use the same generated data.
