# Pagination

Expose result-page destinations in a named native navigation landmark. Pagination is destination navigation, not a router, result-fetching controller or local selection model.

## Anatomy and behavior

Author previous, next and numbered links with real hrefs. Mark the current page with aria-current="page". An unavailable previous or next destination is omitted or rendered as meaningful static text without href. An ellipsis is not an action; use the optional data-vf-pagination-ellipsis hook on non-interactive text. Preserve browser history and normal native link activation.

## Customization

Pagination consumes shared navigation geometry, spacing, typography and current-state paint roles. The default current page uses the accent background and foreground. The comfortable minimum target is 44 CSS px, and compact density uses the shared 36px minimum. Links wrap at narrow widths, preserve focus and adapt to forced colors and reduced motion.

## Usage and accessibility

The application owns total pages, windowing, href construction, current page, result loading and announcements. Keep page names localizable and meaningful. Do not replace a native destination with a fake disabled link or infer the current page on click. For local non-destination actions use Button with application-owned state rather than this destination API.

## First and last destinations

When results span many pages, compose optional First and Last links with the existing item hook. They are ordinary destinations, not separate commands or a new component part. A link to page 1 can be labelled "First page", and a link to the final page "Last page". Omit a redundant control if the numbered link already makes that destination easy to reach. At either boundary, omit an unavailable control or use static text without an href; do not add tabindex or click handlers to make it appear interactive.

## Long result sets and constrained widths

The consumer decides which numbered destinations to render. A common window retains the first, current and last pages, plus a small number of neighbors. Render an ellipsis only between omitted ranges; it is never a focus target or a link. If omitted pages must be directly reachable, expose a separately labelled page-jump control or a larger window instead of making the ellipsis behave like an undisclosed menu. Keep the current page visible and preserve meaningful source order in LTR and RTL. Allow labels and links to wrap; do not hide valid destinations just to fit a narrow container.

The numbered links may have descriptive localized accessible names such as "Page 2", while the visible label remains "2". If results change dynamically, keep the current destination and update the result summary through application-owned state. Keep focus on a surviving control; when a focused destination disappears, recover focus to the current page link or a meaningful results heading. Native full-page navigation remains valid without JavaScript.

## Direct page jump

For large or unbounded-looking result sets, keep a visible labelled numeric page field with a deliberate Go action and a current/total summary. A user must be able to reach page 50 of 120 directly and continue through neighboring links without stepping through 49 pages. The consumer validates whole numbers from 1 through the known total, preserves the current results on invalid input, and recovers focus to the current page after an accepted jump. Do not fetch or navigate on every keystroke. A native GET form can submit directly to a server-owned results route without script; a client application can handle the same form with its own routing and result policy. Use existing Input and Button styling and semantics, not a new Pagination runtime. Keep the ellipsis noninteractive. Bound the rendered window to endpoints and nearby pages rather than allocating every page in a large result set.
