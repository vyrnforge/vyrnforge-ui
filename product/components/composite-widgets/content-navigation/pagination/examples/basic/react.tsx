import { createRoot } from 'react-dom/client';
import { PaginationItem, PaginationNext, PaginationPrevious, PaginationRoot } from '@vyrnforge/react/pagination';
import { useState } from 'react';

export function Example() {
  const [page, setPage] = useState(2);
  const navigate = (next: number) => (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setPage(next);
  };
  return (
    <>
      <PaginationRoot aria-label="Pagination">
        <PaginationPrevious
          href={page > 1 ? '?page=' + (page - 1) : undefined}
          onClick={page > 1 ? navigate(page - 1) : undefined}
        >
          Previous
        </PaginationPrevious>
        {[1, 2, 3, 4, 5].map((number) => (
          <PaginationItem key={number} href={'?page=' + number} current={page === number} onClick={navigate(number)}>
            {number}
          </PaginationItem>
        ))}
        <PaginationNext
          href={page < 5 ? '?page=' + (page + 1) : undefined}
          onClick={page < 5 ? navigate(page + 1) : undefined}
        >
          Next
        </PaginationNext>
      </PaginationRoot>
      <p role="status">Showing result page {page} of 5.</p>
    </>
  );
}
const root = document.getElementById('root');
if (root) createRoot(root).render(<Example />);
