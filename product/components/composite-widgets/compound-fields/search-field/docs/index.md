# SearchField

A native search editor with an independent clear action.

## When to use

Use the field for entering or clearing a search query. Results, filtering, debounce, requests and empty states belong to the consuming application.

## Density and composition

SearchField inherits the same default single-line height and logical text inset as the other editors. Load the shared foundation stylesheet to opt into comfortable or compact density. The root and clear action retain their native search and button semantics; SearchField does not introduce an explicit size API. At constrained widths or enlarged text, allow the field and its clear action to reflow rather than fixing their height.

## Accessibility

Name the search field and clear action. Preserve native editing and focus behavior; do not imply that a query has been submitted when it has only changed.
