---
'@vyrnforge/react': patch
'@vyrnforge/web': patch
---

Honor explicit React FAB elevation while preserving the default floating shadow. Suppress unavailable Split Button activation callbacks and form submission, and show disabled styling for focusable unavailable actions.

Deprecate ineffective React Toggle Group overrides for the root role and item type and pressed state. Existing calls still compile. Use the group value to control selection and a separate button for form submission.
