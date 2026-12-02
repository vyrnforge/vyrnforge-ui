# React Pagination

Use the public native-anchor parts and keep page state in the consumer.

## React setup

```tsx
import { PaginationRoot, PaginationPrevious, PaginationItem, PaginationNext } from '@vyrnforge/react/pagination';

<PaginationRoot aria-label="Results pages">
  <PaginationPrevious href="?page=1">Previous</PaginationPrevious>
  <PaginationItem href="?page=2" current>
    2
  </PaginationItem>
  <PaginationNext href="?page=3">Next</PaginationNext>
</PaginationRoot>;
```

The current convenience prop sets aria-current="page"; false or omitted preserves authored aria-current. Omit href for an unavailable destination or omit that item entirely. Use CSS-aware browser imports or deliver canonical Web CSS to SSR clients.

## React tokens

Use createTheme with the shared navigation token group for item height, radius, padding, gap, typography and current colors. The application supplies routes and result state, not the library.

## First, last and omitted ranges

Compose existing PaginationItem parts for additional first/last destinations; no special first/last API or client router is required. Use plain noninteractive text with the ellipsis styling hook for omitted pages.

```tsx
<PaginationRoot aria-label="Result pages">
  <PaginationItem href="?page=1">First</PaginationItem>
  <PaginationPrevious href="?page=4">Previous</PaginationPrevious>
  <PaginationItem href="?page=1" aria-label="Page 1">
    1
  </PaginationItem>
  <span data-vf-pagination-ellipsis>…</span>
  <PaginationItem href="?page=5" current aria-label="Page 5">
    5
  </PaginationItem>
  <span data-vf-pagination-ellipsis>…</span>
  <PaginationItem href="?page=10" aria-label="Page 10">
    10
  </PaginationItem>
  <PaginationNext href="?page=6">Next</PaginationNext>
  <PaginationItem href="?page=10">Last</PaginationItem>
</PaginationRoot>
```

Use this fragment with the imports from React setup. The example uses ordinary anchors: it does not manage routing, fetch results or infer page selection. For a client-side router, preserve actual hrefs, modified activation and application-owned focus/recovery. At a boundary, omit an unavailable link or render noninteractive text. Supply localized labels and a consumer-owned window of destinations.

## Large result sets and direct page jumping

The Playground starts at page 50 of 120. Each interactive ellipsis opens a labelled page-range popover with one numeric input and a confirm icon (no page grid). Select the first-page or 10,000-page scenario, open the omitted range, type a page number, then press Enter or the named Go action. Escape dismisses the selector without changing the page. The Direct jump scenario keeps the field visible; Static ellipsis is the noninteractive omission indicator. The generated source contains the same working bounded-window composition, rather than a static list of links. The example uses Popover, Input, Button, Flow, Text and the existing Pagination parts; no additional public Pagination API is required. Set the total, initial page, neighbors, optional first/last links, boundary policy, adaptive/numbered/compact presentation, icons/text/both and minimal/outlined appearance in the Studio. The compact mode uses an editable page field and total; adaptive presentation responds to available container width and preserves focused content during layout changes. Static ellipsis and direct jump retain numbered presentation; the adaptive/compact choice is available in range mode. Use accessible names for icon-only destinations and logical direction in RTL. Showing every page is limited to small result sets. The example limits its configurable demo total to 1,000,000, not the public Pagination component. The consuming application owns actual result counts, page addressing, history, fetches, and localized labels.
