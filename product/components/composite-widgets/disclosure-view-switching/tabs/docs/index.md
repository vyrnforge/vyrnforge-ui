# Tabs

Switch between peer panels within one view. Use named navigation links and explicit current destinations instead when moving between routes.

## Anatomy and behavior

A named tab list contains tabs with unique values and associated tab panels. Keep selection and focus distinct in manual activation. Automatic activation selects the focused tab during arrow navigation; manual activation selects with Enter or Space. Disabled tabs are skipped. Home and End move to the first and last available tabs. Horizontal arrows follow logical direction; vertical tabs use Up and Down.

## Usage and accessibility

Provide meaningful labels and corresponding panel content. Keep one selected enabled tab and stable relationships between tabs and panels. Use automatic activation for readily available content; use manual activation when panel loading would interrupt navigation. The application owns any URL-restoration policy and panel content. Do not move route-level focus for local panel changes.

## Native Web

The public Web stylesheet provides the tab presentation. Native markup requires authored interaction and relationship management for a functional ARIA tab interface; static styling alone is not a managed runtime. Provide readable alternative content when script is unavailable. Framework-managed implementations own their documented keyboard and selection behavior.
