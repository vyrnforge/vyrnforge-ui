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
