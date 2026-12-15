# ColorPicker

A synchronized color input, hexadecimal text editor and optional swatch.

## When to use

Use the picker for a six-digit hexadecimal color. The native picker and text editor share a committed color; invalid draft text is not a committed value.

## Accessibility

Name both editors. The swatch is decorative; the native operating-system color picker is not an inspectable DOM surface.

## Composition

The native color control, hex editor and decorative swatch use a wrapping layout with shared editor boundaries and separate focus indicators. Invalid draft text has the semantic danger boundary; committed acquisition and form behavior remain unchanged. The native picker remains browser-owned.
