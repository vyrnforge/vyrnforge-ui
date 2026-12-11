---
'@vyrnforge/web': minor
'@vyrnforge/react': minor
'@vyrnforge/angular': major
'@vyrnforge/vue': major
---

Allow omitted Checkbox and Radio size to follow applicable scoped control sizing while preserving the existing unconfigured medium indicator and independent native target floor. Explicit sm/md/lg retain their nominal indicator geometry. Angular size inputs can now return undefined when omitted; consumers inspecting these inputs must distinguish authored size from effective CSS geometry. Native selection and form semantics remain unchanged.

Angular and Vue migration: use an explicit `size="md"` where the previous fixed medium is required, or handle `undefined` when reading the Angular directive's size signal or the Vue component's public size prop. Omitted size represents author intent, not a computed CSS measurement. Consumers targeting the former default `data-vf-size="md"` marker should use explicit medium or the component marker instead.

The unchanged explicit `sm`, `md`, and `lg` values are the compatibility path. For instance inspection, distinguish the authored prop from the effective inherited CSS size. To recover the old fixed-medium behavior, explicitly author `size="md"` on Checkbox/Radio; to recover the old unconfigured visual default, remove the new scope attribute. The packages remain private `0.0.0-rebuild`; these levels are release-intent signals, not an actual publication.
