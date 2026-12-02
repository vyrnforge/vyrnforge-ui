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

The Playground starts at page 50 of 120. Either ellipsis replaces the central numbered links with an inline page-entry form, prefilled with the current page. Enter any valid page from 1 to the total, not just the omitted range. The native numeric Input uses min=1, max=total, step=1 and a mobile Go keyboard hint; invalid, fractional, exponential or out-of-range page addresses cannot submit. Press Enter to navigate (no separate confirmation button); press Escape or Cancel to restore the previous presentation without navigating. Previous and Next remain real destinations in stable outer slots. Compact presentation uses the same entry field continuously, with the same Enter-to-jump instruction and no confirmation button. A visible Cancel action remains in temporary numbered-to-entry mode for pointer and touch users. Adaptive presentation uses container width and preserves focused content during layout changes. Static ellipsis is the noninteractive numbered alternative. The generated source contains the same bounded-window composition using Input, Button, Icon, Flow, Text and existing Pagination parts, with no overlay or new public runtime. Four scenarios cover the ordinary, first-page, large-set and compact experiences; additional customization is available in the inspector. The demo limits its configurable total to 1,000,000, not the public Pagination component. The application owns URLs, result loading, history and localized labels.
