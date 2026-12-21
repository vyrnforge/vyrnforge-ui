# Typography foundation

The canonical framework-neutral typography role vocabulary lives in `core/index.ts`.
The shared browser presentation lives in `web/`; Web, React, Angular, Vue and
Elements consume the same roles and CSS. This is not a new component or theme
engine. Existing component APIs, semantic hosts and supported surfaces remain
unchanged.

## Choosing a surface

| Use case               | Entry point                            | Example                                                                          |
| ---------------------- | -------------------------------------- | -------------------------------------------------------------------------------- |
| Typed role selection   | `@vyrnforge/core/typography`           | `typographyRoles` and `TypographyRole`                                           |
| Existing semantic host | `@vyrnforge/web/styles/typography.css` | `<h2 data-vf-typography="title-lg">Billing</h2>`                                 |
| Rich document          | `@vyrnforge/web/styles/typography.css` | `<article data-vf-prose>...</article>`                                           |
| React text             | `@vyrnforge/react/text`                | `<Text as="h2" variant="title-lg">Billing</Text>`                                |
| Source code            | `@vyrnforge/react/code`                | `<Code variant="body-sm">pnpm build</Code>` or `<CodeBlock>{source}</CodeBlock>` |
| Keyboard input         | `@vyrnforge/react/kbd`                 | `<Kbd variant="label-md">Enter</Kbd>`                                            |

Choose the HTML element for meaning first. The visual role never changes the heading level, adds interaction or supplies an accessible name.
Use the neutral hook on a host that owns its own color and margins. Text sets a theme foreground and resets margins.
For a custom role, augment the Core type and supply matching CSS for both the neutral and Text hooks.

## Contracts and presentation

- `@vyrnforge/core/typography`: `typographyRoles`, `BuiltInTypographyRole`,
  `TypographyRole`, and the declaration-merging `TypographyRoleOverrides`.
- `@vyrnforge/web/styles/typography.css`: token-backed role resolution and opt-in
  CSS presentation. `data-vf-typography="label-md"` works on native hosts without
  changing their semantics, margin or foreground. A neutral role takes precedence
  over a legacy Text variant on the same host.
- `data-vf-prose`: opt-in native content presentation using existing tokens.
- `@vyrnforge/web/text` retains the existing exports as aliases, including the
  legacy `TextVariantOverrides` module augmentation point. Both augmentations contribute
  to the same resolved vocabulary; disabling a role takes precedence. Custom roles still
  require consumer CSS, and disabling a role changes its TypeScript vocabulary,
  not the built CSS. New applications should augment the Core module instead.
- `@vyrnforge/web/styles/text.css` continues to style Text, including its margin,
  foreground and mark treatment. `@vyrnforge/web/styles/native-elements.css`
  remains a compatibility stylesheet entrypoint.

Design tokens and theme generation remain owned by their existing infrastructure.
Role resolution uses CSS custom properties at the consuming host, including
nested theme scopes, without a JavaScript runtime. Component-specific layout,
paint, semantics, interactions, and size-to-role mappings remain with their
respective owners. Framework adapters must not introduce a competing scale.
The 18 existing roles, default treatment and fluid display scale are retained.
