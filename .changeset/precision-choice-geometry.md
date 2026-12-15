---
'@vyrnforge/web': patch
---

Refine Checkbox and Radio optical geometry to 16/20/24px-equivalent indicators while retaining independent 24/24/28px-equivalent native targets at the default scale. Add immediate pressed-state paint without altering semantics, form participation, explicit/scoped sizing precedence, keyboard behavior or forced-colors native presentation. Consumers with pixel-sensitive compositions should revalidate the visible indicator size.

Refine Switch press artwork independently of its native target, Slider thumb inset separation without changing anchor geometry, RangeSlider keyboard focus, and Rating empty-outline contrast and option hover. Native control contracts, forced colors and reduced-motion support remain unchanged in intent.
