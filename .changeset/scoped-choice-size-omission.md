---
'@vyrnforge/web': patch
'@vyrnforge/react': patch
'@vyrnforge/angular': major
'@vyrnforge/vue': patch
---

Allow omitted Checkbox and Radio size to follow applicable scoped control sizing while preserving the existing unconfigured medium indicator and independent native target floor. Explicit sm/md/lg retain their nominal indicator geometry. Angular size inputs can now return undefined when omitted; consumers inspecting these inputs must distinguish authored size from effective CSS geometry. Native selection and form semantics remain unchanged.

Angular migration: use an explicit `size="md"` where the previous fixed medium is required, or handle `undefined` when reading the directive's size signal. Omitted size represents author intent, not a computed CSS measurement. Consumers targeting the former default `data-vf-size="md"` marker should use explicit medium or the component marker instead.
