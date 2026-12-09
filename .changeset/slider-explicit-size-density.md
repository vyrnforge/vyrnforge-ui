---
'@vyrnforge/web': patch
'@vyrnforge/react': patch
'@vyrnforge/angular': patch
'@vyrnforge/vue': patch
---

Align Slider size and inherited density with the shared control contract. Omitted size inherits density; explicit sm/md/lg retain their nominal targets. Omit size rather than passing md to retain automatic compact sizing. Angular size signals distinguish omission with undefined. Keep native range semantics, existing track/thumb tokens and presentation alignment.
