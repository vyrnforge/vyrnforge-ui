---
'@vyrnforge/react': patch
'@vyrnforge/angular': patch
'@vyrnforge/vue': patch
---

Normalize Listbox and MultiSelect membership to unique nonempty keys, preserving existing order and temporarily unavailable selected identities. Guard empty selection candidates and align MultiSelect reset with the same normalized membership. Document the authored DOM and controlled reconciliation boundaries.
