# SearchField

A native search editor with an independent clear action.

## When to use

Use the field for entering or clearing a search query. Results, filtering, debounce, requests and empty states belong to the consuming application.

## Density and composition

SearchField inherits the same default single-line height and logical text inset as the other editors. Load the shared foundation stylesheet to opt into comfortable or compact density. The shared joined editor recipe reserves space for the text input, permits action-label wrapping, and coordinates hover, pressed, disabled and keyboard focus with PasswordField. The root and clear action retain their native search and button semantics; SearchField does not introduce an explicit size API. At constrained widths or enlarged text, reserve enough inline space to read and edit the query. Use an icon-only clear button (the existing React default is ×) with an explicit accessible name, or reflow the full-text action in a consumer-owned layout. Preserve native button and focus behavior; do not truncate the editor to its padding or shrink the action below its target minimum.

## Accessibility

Name the search field and clear action. Preserve native editing and focus behavior; do not imply that a query has been submitted when it has only changed.

## Event payload

Value changes request a string query, not search submission. Vue exposes the typed `update:value` event; React and Angular preserve their existing typed callback and output. Elements uses its documented authored DOM contract.
