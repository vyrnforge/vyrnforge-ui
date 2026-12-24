# Input

Input preserves the native single-value input with canonical shared styling.

## When to use

Use native input types, including text, email, URL, search, telephone, number, password, temporal and color modes. The browser owns editing, selection, autofill, constraint validation and native picker UI. The numeric size attribute retains its HTML meaning; applicable scoped control size, otherwise inherited density, controls the default visual geometry. Use TextField for reusable label/help/error relationships and adornments, and existing specialized fields for custom stepping, search or password visibility.

## Native editing and relationships

Always provide an accessible name, preferably a persistent visible label. Author explicit description IDs and error messages; aria-invalid signals application validation while user-invalid presents browser validity after interaction. Do not replace native editing or introduce a form runtime. Requiredness must be communicated in text when needed. Native attributes remain authoritative.

## React composition

Import `Input` from `@vyrnforge/react/input`. The ref points to the native input. Pair a persistent label's `htmlFor` with the input's `id` and supply `name` for form submission. Use `fieldSize` for visual sizing and `size` for the native character width. CSS-aware browser bundlers include the stylesheet automatically. Include the extracted client stylesheet in server-rendered pages.

## Choosing a field component

Use Input for single-line native editing, Textarea for a standalone multiline editor and TextField for built-in label, description and error relationships. The playground shares its text-like type choices with TextField. Native Web also demonstrates browser-owned number, date and color inputs.

## React tokens

Use `ThemeScope` for local overrides or `createTheme` and `renderThemeCss` for an application theme. The `control` group sets shared geometry, `editor` sets common field appearance and `input` controls value and placeholder typography. For a custom search surface, place one unstyled Input inside `data-vf-editor-surface` and keep the focus indicator visible.

## Native Web

Load `@vyrnforge/web/styles/input.css` and use the native element with `data-vf-input`. Custom Elements apps use the same markup. Angular uses `vfInput` and Vue exposes `Input`.

## Presentation

Outlined is the default. Filled uses a tinted surface with an underline; underlined uses a transparent surface. Unstyled removes primitive border, background, and padding but retains visible keyboard focus, native semantics, and shared control typography. Native Web uses data-vf-editor-variant, data-vf-editor-size (sm/md/lg), data-vf-editor-full-width, and data-vf-editor-align (start/center/end). Omit size styling to inherit applicable scoped sizing or density; HTML size remains numeric. Use the shared control typography and semantic tokens through createTheme, or ordinary CSS for intentional instance customization. A composed surface may use data-vf-editor-surface around one unstyled native editor; the composition owns its padding, label relationships and surrounding layout.
