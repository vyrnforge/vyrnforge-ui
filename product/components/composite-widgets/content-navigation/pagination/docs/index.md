# Pagination

Expose result-page destinations in a named native navigation landmark. Pagination is destination navigation, not a router, result-fetching controller or local selection model.

## Anatomy and behavior

Author previous, next and numbered links with real hrefs. Mark the current page with aria-current="page". An unavailable previous or next destination is omitted or rendered as meaningful static text without href. A static ellipsis is not an action; use the optional data-vf-pagination-ellipsis hook on non-interactive text. An interactive ellipsis is a labelled native button that switches the numbered navigation to direct page entry. Either button accepts any valid page, not only its omitted range. Preserve browser history and normal native link activation.

## Customization

Pagination consumes shared navigation geometry, spacing, typography and current-state paint roles. The default current page uses the accent background and foreground. The comfortable minimum target is 44 CSS px, and compact density uses the shared 36px minimum. Inactive destinations are borderless by default; set data-vf-pagination-appearance="outlined" on the root for required-contrast link boundaries. The existing interactive range button has independent focus and open-state paint. Optional authored data-vf-pagination-directional icons mirror in RTL. Numbered links wrap, or an adaptive consumer composition may use numbered/compact presentation hooks and a labelled page input to preserve every destination in constrained containers. The numbered and compact regions share a flexible center slot so the previous/next controls stay in place when switching modes. Keep focused content visible until focus leaves. Adaptive and compact presentation share the direct page-entry form; static ellipsis retains numbered destinations. Preserve focus, forced colors and reduced motion.

## Usage and accessibility

The application owns total pages, windowing, href construction, current page, result loading and announcements. Keep page names localizable and meaningful. Do not replace a native destination with a fake disabled link or infer the current page on click. For local non-destination actions use Button with application-owned state rather than this destination API.

## First and last destinations

When results span many pages, compose optional First and Last links with the existing item hook. They are ordinary destinations, not separate commands or a new component part. A link to page 1 can be labelled "First page", and a link to the final page "Last page". Omit a redundant control if the numbered link already makes that destination easy to reach. At either boundary, omit an unavailable control or use static text without an href; do not add tabindex or click handlers to make it appear interactive.

## Long result sets and constrained widths

The consumer decides which numbered destinations to render. A common window retains the first, current and last pages, plus a small number of neighbors. Render an ellipsis only between omitted ranges. A static ellipsis is never a focus target or a link. When omitted pages must be directly reachable, prefer a named ellipsis button that temporarily replaces the numbered links with a focused digit-only page input, total and an Enter-to-submit instruction. Keep previous and next destinations available. Keep the current page visible and preserve meaningful source order in LTR and RTL. Allow labels and links to wrap; do not hide valid destinations just to fit a narrow container.

The numbered links may have descriptive localized accessible names such as "Page 2", while the visible label remains "2". If results change dynamically, keep the current destination and update the result summary through application-owned state. Keep focus on a surviving control; when a focused destination disappears, recover focus to the current page link or a meaningful results heading. Native full-page navigation remains valid without JavaScript.

## Direct page jump

For large result sets, keep a current/total summary and a discoverable way to jump to any valid page: a labelled page-entry button or a visible numeric page field with deliberate form submission. A user must be able to reach page 50 of 120 directly and continue through neighboring links without stepping through 49 pages. For strict page addresses use Input type="text" with inputmode="numeric" and a digits-only pattern. Reject a complete proposed edit outside 1..total rather than stripping characters or clamping it to a different destination. Permit an empty draft during replacement and defer rejection during IME composition. Validate again on Enter; no generic key filter or change to NumberField semantics. The consumer validates whole numbers from 1 through the known total, preserves the current results on invalid input, and recovers focus to the current page after an accepted jump. Do not fetch or navigate on every keystroke. A native GET form can submit directly to a server-owned results route without script; a client application can handle the same form with its own routing and result policy. Use existing Input and Button styling and semantics, not a new Pagination runtime. Keep static ellipses noninteractive. Interactive ellipses open the same inline editor for all pages, initially containing the current page, with focus and text selection. Enter confirms through native single-field form submission; request the mobile keyboard Go action. Escape restores the initiating button, or the compact field when constrained. Moving focus away dismisses the temporary editor without submitting; no cancel button is required. After a successful jump, focus the current link or the compact field. The current/total summary remains available while editing. Do not introduce a popup or render a grid of suggested pages. Bound the rendered window to endpoints and nearby pages rather than allocating every page in a large result set.

## Optional items per page

Compose a named NativeSelect or Select outside the navigation landmark, with consumer-provided size choices and a result-range summary. The consumer calculates page count from total items and selected size, and owns result fetching, URL updates and page-change policy. The example resets to page 1 on size change and recomputes the upper jump bound; zero results use a one-page logical fallback and a zero-result summary. A bare Pagination does not require a size selector or item count.
