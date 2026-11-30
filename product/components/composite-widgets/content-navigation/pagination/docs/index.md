# Pagination

Expose result-page destinations in a named native navigation landmark. Pagination is destination navigation, not a router, result-fetching controller or local selection model.

## Anatomy and behavior

Author previous, next and numbered links with real hrefs. Mark the current page with aria-current="page". An unavailable previous or next destination is omitted or rendered as meaningful static text without href. An ellipsis is not an action; use the optional data-vf-pagination-ellipsis hook on non-interactive text. Preserve browser history and normal native link activation.

## Customization

Pagination consumes shared navigation geometry, spacing, typography and current-state paint roles. The default current page uses the accent background and foreground. The comfortable minimum target is 44 CSS px, and compact density uses the shared 36px minimum. Links wrap at narrow widths, preserve focus and adapt to forced colors and reduced motion.

## Usage and accessibility

The application owns total pages, windowing, href construction, current page, result loading and announcements. Keep page names localizable and meaningful. Do not replace a native destination with a fake disabled link or infer the current page on click. For local non-destination actions use Button with application-owned state rather than this destination API.
