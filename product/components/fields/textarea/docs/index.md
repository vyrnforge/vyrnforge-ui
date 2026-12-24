# Textarea

Textarea preserves the native multiline textarea with canonical shared styling.

## When to use

Use native rows, cols, wrap, maxLength, required, autocomplete, disabled and readOnly attributes. The browser owns multiline editing, selection, IME, resize, form participation and constraint validation.

## Choosing a field component

Use Textarea for a standalone multiline editor. Use TextField for a built-in label, description or error message. On TextField, `autosize` selects the multiline editor automatically.

## React composition

Import `Textarea` from `@vyrnforge/react/textarea`. The ref points to the native textarea. Connect the label with `htmlFor` and `id`, and supply `name` for form submission. Use `rows={4}` for a fixed initial height or `autosize minRows={1} maxRows={6}` for a growing editor. CSS-aware bundlers load the stylesheet automatically. Include the extracted stylesheet in server-rendered pages.

## React tokens

Use `ThemeScope` for local overrides or `createTheme` with `renderThemeCss` for an application theme. Use the `editor` group for shared appearance and `textarea` for multiline value and placeholder typography.

## Native editing and relationships

Always provide an accessible name, preferably a persistent visible label. Author explicit description IDs and error messages; aria-invalid signals application validation while user-invalid presents browser validity after interaction. Do not replace native editing or introduce a form runtime. Requiredness must be communicated in text when needed. Native attributes remain authoritative.

## Native Web

Load `@vyrnforge/web/styles/textarea.css` and use the native element with `data-vf-textarea`. Custom Elements apps use the same markup. Angular uses `vfTextarea` and Vue exposes `Textarea`.

## Presentation and multiline sizing

Textarea shares the Input editor presentation: outlined, filled, underlined, unstyled; applicable scoped control sizing (otherwise inherited density) or explicit fieldSize; fullWidth and logical textAlign. Native Web uses the same data-vf-editor-* hooks. Unstyled keeps keyboard focus and native editing, without primitive border, background or padding.

Opt into autosize with data-vf-textarea-autosize (React autosize). In supporting browsers CSS field-sizing grows with text and wraps at the available width. Set minRows/maxRows in React; row bounds and columns are instance sizing inputs, not global theme roles. Use rows/cols for the native fallback and cols for autosizing width when not fullWidth. Without field-sizing, native rows/cols and resize remain available; automatic growth and row limits are not promised. In autosize mode vertical drag resizing is disabled in supporting browsers; horizontal or both requests retain horizontal resizing. Without autosize, data-vf-textarea-resize accepts none, vertical, horizontal or both. CSS min/max block size remain available for instance overrides.

## Native Web customization

Native Web authors may use `--vf-textarea-min-rows`, `--vf-textarea-max-rows` and `--vf-textarea-cols` as instance sizing inputs. React consumers use the native props and typed theme API instead.
