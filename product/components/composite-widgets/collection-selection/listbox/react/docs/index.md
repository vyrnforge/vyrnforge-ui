# React Listbox

## React setup

Import `ListboxRoot, ListboxOption` from `@vyrnforge/react/listbox` and load `@vyrnforge/web/styles/listbox.css`.

Omit `selectionMode` or set it to `"single"` for string-valued selection. Set `selectionMode="multiple"` for string-array selection. The value, default value and callback payload are inferred together from that mode. Use `defaultValue` for uncontrolled state or `value` and `onValueChange` for controlled state. Use `textValue` for typeahead when the authored label differs from the value.

For an application that switches modes at runtime, branch when constructing the props and pair each mode with its appropriate value shape. A union-valued variable paired with an independently union-valued mode cannot establish that relationship. Preserve the owning application's selection conversion policy rather than relying on implicit component coercion.

Migration: code that previously supplied a scalar in multiple mode must pass an array; code supplying an array in single mode must choose a scalar. The existing `ListboxValue` union remains available for consumers representing both modes. Angular, Vue and Elements retain their idiomatic authored contracts.
