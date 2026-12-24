# Icon

Icon is a retained elemental primitive in the Media responsibility family. It renders reusable SVG artwork but does not own interaction.

## Artwork contract

`IconDefinition` and `defineIcon(...)` from `@vyrnforge/web/icon` define framework-neutral SVG artwork. The optional `@vyrnforge/icons` package provides first-party glyph definitions; renderer packages remain independent from that catalog.

The public presentation axes are variant `outlined | filled`, shape `rounded | sharp`, and size `sm | md | lg`.

## Native Web

Load `@vyrnforge/web/styles/icon.css` and author SVG markup using the stable `data-vf-icon` contract. Icon inherits `currentColor` from its owning component or surrounding content.

## React authoring

Pass a definition from a granular catalog import such as `@vyrnforge/icons/bookmark` or your own `defineIcon` result to `Icon`. A ref points to the SVG. Set `label` only for standalone meaning. The renderer supplies the accessibility role, name, hidden state and focusability.

## Simple custom SVG

Use `SvgIcon` for one-off paths and `createSvgIcon` for reusable React artwork. Both default to a 24 by 24 viewBox and medium size. Override `viewBox` for a different canvas. Use `defineIcon` when you need shared variants or shapes across frameworks.

## React color and theming

Use `tone` on `Icon`, `SvgIcon` or a component created with `createSvgIcon`. Apply `currentColor` to the path fill or stroke to follow the theme. Explicit path colors stay independent.

## Inline SVG tags

For raw SVG, use the `data-vf-icon` hook and supply the accessibility attributes yourself. Keep interactive behavior and focus on the surrounding control.

## Accessibility

Icons are decorative by default and should be hidden from assistive technology. When an icon itself carries standalone meaning, provide an explicit accessible label and expose image semantics. VyrnForge does not invent labels.

When Icon appears inside an already named Button, Link, or other interactive owner, the interactive component owns the accessible name and Icon remains decorative. Icon itself is not focusable or interactive.
