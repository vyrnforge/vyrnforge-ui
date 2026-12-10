---
'@vyrnforge/elements': patch
---

Isolate ToggleGroup and RangeSlider CustomEvent value arrays from uncontrolled committed state. Mutating an event detail must not change future pressed membership, native range constraints or form submission.
