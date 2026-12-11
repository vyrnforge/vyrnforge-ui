---
'@vyrnforge/web': minor
---

Reuse the same nominal editor size recipe for native Input, Textarea, NativeSelect, composed TextField and Select controls, including the authored Select popup option recipe. Scoped size selects the same token geometry as an explicit size without changing native size, rows, cols, form state, appearance or picker ownership. Autocomplete's composed TextField editor inherits the same geometry. Keep unrelated families, intrinsic dimensions and unconfigured density fallbacks independent.
