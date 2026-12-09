---
'@vyrnforge/core': patch
'@vyrnforge/react': patch
'@vyrnforge/angular': patch
'@vyrnforge/vue': patch
'@vyrnforge/elements': patch
---

Make Listbox typeahead follow its native authored language across enhanced ports. Use locale-neutral Unicode casing when a locale is not declared, rather than ambient runtime casing. Preserve normalized prefix matching, focus/selection independence and the existing public API.
