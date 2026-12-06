---
'@vyrnforge/web': patch
'@vyrnforge/react': patch
'@vyrnforge/angular': patch
'@vyrnforge/vue': patch
---

Correct explicit Button, ToggleButton and enhanced Switch size overrides under compact density. Omitted size inherits density; explicit sm/md/lg use nominal control tokens. Consumers relying on explicit md shrinking in compact scopes should omit size instead. Angular size signals now distinguish omission with undefined. Native activation, focus, pressed/checked state and FAB geometry remain unchanged.
