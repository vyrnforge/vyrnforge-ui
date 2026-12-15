# VyrnForge theme authoring

VyrnForge uses **one shared Web CSS token and theme contract**. The optional
`@vyrnforge/web/theme` entrypoint composes named palette scales and existing
semantic color roles into CSS. It does not implement theme registration,
state management, automatic CSS injection, React context or a mandatory provider.

## Define a palette-backed theme

```ts
import { createTheme, renderThemeCss } from '@vyrnforge/web/theme';

const oceanLight = createTheme({
  name: 'ocean-light',
  appearance: 'light',
  palette: {
    ocean: {
      50: '#ecfeff', 100: '#cffafe', 200: '#a5f3fc',
      600: '#0891b2', 700: '#0e7490', 800: '#155e75',
    },
  },
  colors: {
    'accent-background': '{ocean.600}',
    'accent-background-hover': '{ocean.700}',
    'accent-background-pressed': '{ocean.800}',
    'accent-foreground': '#ffffff',
    'accent-subtle': '{ocean.50}',
    'accent-subtle-hover': '{ocean.100}',
  },
  tokens: { '--vf-radius-surface': '0.75rem' },
});

const css = renderThemeCss(oceanLight);
// Write css to a static application stylesheet during your build.
```

Load `@vyrnforge/web/styles.css` before that generated stylesheet, then
select the theme with a DOM scope:

```html
<section data-vf-theme="ocean-light">
  <!-- Any Web, React, Vue, Angular or Elements consumer -->
</section>
```

The generated stylesheet uses `[data-vf-theme]` within the existing
`vyrnforge.themes` cascade layer. It is SSR-safe and portable; the
application owns delivering the resulting CSS and persisting user preferences.

## Extend without copying an entire theme

```ts
const rounded = createTheme({
  name: 'ocean-rounded',
  base: oceanLight,
  tokens: { '--vf-control-radius': '0.75rem' },
});

const stylesheet = [oceanLight, rounded].map(renderThemeCss).join('\n');
```

`base` inherits resolved semantic values, authoring palette families, and
public token overrides, without mutating the parent. A derived theme must
use the same light/dark appearance as its base. Define separate light and
dark themes when each needs distinct accent and contrast relationships.

## Contract and boundaries

- `palette` holds authoring-only raw shades, e.g. `ocean.600`. The `{ocean.600}`
  reference resolves at authoring time; numeric shades are not public runtime
  CSS variables or mandatory component palette names.
- `colors` accepts the generated union of currently documented semantic
  Web roles (e.g. `accent-background`, `surface`, `text-muted`, `focus-ring`).
- `tokens` accepts only currently documented public runtime `--vf-*` tokens,
  including spacing, typography, shadow, control size, radius and motion.
- Unspecified semantic colors are filled from the complete built-in appearance
  baseline. Nested custom themes therefore do not accidentally inherit the
  surrounding region's light/dark colors.
- The input is validated for theme names, token names, palette references and
  unsafe declaration characters; invalid CSS declarations are rejected.
- `renderThemeCss` is a pure function. It neither injects style tags nor
  applies the theme. CSS is still the runtime theme authority.

Theme creation **does not establish contrast compliance**. Verify foreground
and background contrast, hover/pressed/disabled states, focus rings,
forced colors and component compositions in both appearances. A raw shade
does not imply accessible foreground or interactive state colors.

Built-in controls apply semantic foreground, background, border and state paint together. Default interaction feedback does not interpolate semantic color pairs, including when a nested or system appearance changes. Motion tokens remain available for non-color geometry, disclosure and loading. Consumer-authored color transitions must preserve applicable contrast throughout the transition, not only at its endpoints.

RTL direction, localization, reduced motion and density remain independent
from theme identities, following the existing VyrnForge foundation contracts.

## Surface hierarchy and Precision defaults

`surface-canvas` (`--vf-color-surface-canvas`) is the application canvas; `surface` is the ordinary content surface; `surface-subtle` is an understated in-flow surface. `surface-elevated` is reserved for floating collections, menus, dialogs, and transient feedback. Interactive hover/pressed and selected colors remain separate roles. Light surfaces may share the same paint while differing in elevation and purpose. Dark elevated surfaces are intentionally lighter than the canvas.

React exposes the same roles through `colors.surfaceCanvas` and `colors.surfaceElevated`. All appearances and custom theme definitions include both roles. If a previous custom theme changed only `--vf-color-surface` and expected that color on popovers, explicitly customize `--vf-color-surface-elevated` as well. Likewise, set the canvas role for custom application shells. Verify all foreground, focus and state pairs when authoring a brand theme.

The Precision defaults use 8px-equivalent control and 12px-equivalent surface radii; ordinary sm/md/lg control heights remain 32/40/48px-equivalent. Existing consumer token overrides still apply.

## Customize TextField as a component

Optional component-owned tokens are accepted by the same pure theme authoring function. They are not a second theme system: shared Web CSS resolves absent values from the existing semantic roles at the point of consumption.

```ts
const fieldTheme = createTheme({
  name: 'field-brand',
  tokens: {
    '--vf-text-field-value-font': '400 1rem/1.5 var(--vf-font-family-sans)',
    '--vf-text-field-label-font': '600 0.875rem/1.5 var(--vf-font-family-sans)',
    '--vf-text-field-placeholder-font': '400 0.875rem/1.5 var(--vf-font-family-sans)',
    '--vf-text-field-radius': '0.75rem',
  },
});
```

Use `renderThemeCss(fieldTheme)` and select its existing theme scope. The value, placeholder, label, message and affix roles each accept a CSS font shorthand (`--vf-text-field-<role>-font`) and letter-spacing length or normal (`--vf-text-field-<role>-letter-spacing`). Default placeholder typography inherits the value; other roles use shared control/body roles. Also available: radius (length), background and border-color (CSS colors); their fallbacks are the semantic control radius, variant surface and required border. Semantic focus/disabled/invalid colors remain authoritative. Custom themes must still be checked for contrast, enlarged text and focus visibility. Native input className/style overrides intentionally target the editing control, not the field root.


### Editing primitives

Use `createTheme({ tokens: { ... } })` with optional `--vf-editor-value-font`, `--vf-editor-placeholder-font`, corresponding `-letter-spacing` tokens, `--vf-editor-radius`, `--vf-editor-background`, and `--vf-editor-border-color`. They supplement the semantic control defaults; native states still govern focus, invalid and disabled presentation. Input and Textarea can override their value and placeholder fonts via `--vf-input-value-font`, `--vf-input-placeholder-font`, `--vf-textarea-value-font` and `--vf-textarea-placeholder-font`. TextField retains its existing composition-specific tokens, with shared editor fallbacks. Local CSS or the native style attribute can intentionally override individual instances. No additional theme provider is needed.


## Scoped control sizing

The scope selects a semantic nominal size for participating controls; it is not a
new theme identity or a replacement token system. Load the aggregate
`@vyrnforge/web/styles.css`, or the existing granular
`@vyrnforge/web/styles/foundation.css` plus the required component styles.

```html
<html data-vf-control-size="md" data-vf-density="comfortable">
  <!-- Omitted visual size uses Medium in participating controls. -->
  <section data-vf-control-size="sm" data-vf-density="compact">
    <button data-vf-button type="button">Inherit Small</button>
    <button data-vf-button data-vf-size="md" type="button">Explicit Medium</button>
    <input data-vf-input aria-label="Search" size="20">
  </section>
</html>
```

The nearest valid scope selects `sm`, `md` or `lg`; removing the attribute
restores inherited selection or the owner's existing default. Explicit
component size wins over the scope. Switch accepts an explicit size on its
native input or presentation host; the input wins when both specify size.
Density still owns independent layout rhythm and the unconfigured legacy
fallback; it does not rescale a selected nominal size. Existing theme tokens
remain the authority for dimensions. CSS resolves them at the consuming
owner, not as inherited absolute lengths. Do not author private `--_vf-*`
resolver properties.

Initial coverage: ordinary Button/ToggleButton, Input, Textarea, NativeSelect,
TextField, Select (control, bare trigger and authored popup option recipe),
Checkbox/Radio and Switch; composed Autocomplete reuses TextField for its
editor shell. Component-specific geometry remains intentional, including
the native picker, multiline rows/cols, checkbox/radio indicators, switch
track, thumb and native target floors. FAB, Avatar, Slider and other
unreviewed families do not gain a new scope contract by association.
Relocated overlay/portal and group defaults require explicit conformance;
native popovers kept in authored DOM retain CSS inheritance. The scope is
separate from createTheme: application code owns its selection and
persistence. No framework provider, new theme singleton or global behavioral
state is needed. This coverage statement does not imply additional
framework component support.
