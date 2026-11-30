# React Switch

## React setup

Import `Switch` from `@vyrnforge/react/switch`. Supported CSS-aware browser bundlers load its component styles automatically. The forwarded ref identifies the native HTMLInputElement, not the presentation wrapper.

## Basic usage

Use the optional label prop for a visible name, or provide an accessible name with aria-label or an external label associated by id. The label must describe the setting, not change when the setting changes.

## Enhanced presentation

Choose size sm, md or lg, shape pill, rounded or square, variant filled or outlined, and color accent, success, warning, info or danger. Size changes the visual track and independent hit target. Label placement is start or end, relative to direction. Do not rely on color alone to communicate state.

## Artwork

Provide decorative React nodes using thumbArtwork or trackArtwork, with checked and unchecked entries. Use Icon for shared icon rendering, or author noninteractive SVG. Alternatively, use trackLabels with short checked and unchecked strings; trackLabels takes precedence over trackArtwork. Keep the accessible setting name independent. Do not put focusable content in artwork.

## Forms and states

Use defaultChecked for uncontrolled state, or checked with onCheckedChange for controlled state. Native onChange is also supported; if both callbacks are supplied the native callback runs first, and preventing default suppresses the boolean callback. Keep ownership stable across renders. Reset controlled state explicitly when handling native form reset.

Use disabled to remove activation and normal form participation; readOnly and loading instead block user activation while retaining focus and the committed checked value for submission. Loading is application-owned: provide a status message when the operation matters. Use native name, value, required, and application-owned aria-invalid and aria-describedby.

## Styling and accessibility

Use the typed `switch` group with ThemeScope or createTheme to change medium baseline track width, track height, thumb size, track radius, thumb radius, padding, checked and unchecked track paint, thumb paint, borders, shadow, artwork size, state label typography and label spacing. Size offsets derive from the same geometry. Explicit theme token overrides take precedence over the built-in shape presets.

```tsx
import { ThemeScope } from '@vyrnforge/react';
import { Switch } from '@vyrnforge/react/switch';

<ThemeScope tokens={{ switch: { trackWidth: '56px', trackHeight: '28px', thumbSize: '22px' } }}>
  <Switch label="Notifications" defaultChecked />
</ThemeScope>
```

The enhanced React component adds a presentation and label wrapper. Existing input attributes, events, name, value, id and ref remain on the native input. Use the shared theme tokens rather than selectors that assume the input is the outer visual box. Native Web bare-input markup remains supported.
