---
'@vyrnforge/core': patch
---

Apply locale-aware casing before removing combining marks in normalized typeahead matching. Preserve Turkish and Azerbaijani dotted/dotless I distinctions and canonical-equivalent input without changing the public API, authored text, or component focus policy.
