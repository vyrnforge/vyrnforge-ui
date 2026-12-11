---
'@vyrnforge/web': patch
---

Apply shared scoped size selection to Switch's independent track, thumb and enhanced native target recipes. Explicit size on the native input wins over the presentation host default; unconfigured geometry and the 24px target floor remain unchanged. ToggleButton receives the shared Button sizing recipe without a new runtime.
