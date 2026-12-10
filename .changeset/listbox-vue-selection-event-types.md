---
'@vyrnforge/vue': patch
---

Correct Listbox's Vue `update:value` listener payload type to `string | string[]`, matching the already-emitted selection values. Preserve event name, runtime behavior and controlled state semantics.
