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

The Playground starts at page 50 of 120. Either ellipsis replaces the central numbered links with a focused page editor prefilled with the current page. This strict page-address editor uses Input type="text", inputMode="numeric" and a whole-digit pattern, rejecting entire edits outside 1 through the known total (including pasted negative, decimal, comma or exponential text). Empty drafts are allowed while replacing the value; Enter validates and navigates, Escape or leaving the field cancels without navigation. No confirm or cancel button. Previous and Next remain actual links. Compact presentation shares the same editor; adaptive presentation preserves focused content across resizing. Static ellipsis is the noninteractive alternative.

The optional Items per page scenario composes a NativeSelect with choices 10, 25, 50 and 100 and a result-range summary outside the navigation landmark. Changing the size resets to page 1, computes the new total and updates every destination and jump limit. The app owns item counts, choices, URL addressing, loading and page-change policy; the example does not fetch data. No new public Pagination runtime is introduced.

The direct-entry example uses the existing small Input size and centered numeric alignment, with a digit-aware width. The optional page-size NativeSelect uses the same small editor size. Navigation targets retain their larger documented hit areas; no new component API is required.
