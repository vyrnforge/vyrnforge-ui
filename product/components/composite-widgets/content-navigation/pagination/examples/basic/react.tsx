import { createRoot } from 'react-dom/client';
import { PaginationItem, PaginationNext, PaginationPrevious, PaginationRoot } from '@vyrnforge/react/pagination';
import { Fragment, useEffect, useRef, useState } from 'react';

const totalPages = 10;

export function Example() {
  const [page, setPage] = useState(2);
  const currentLink = useRef<HTMLAnchorElement>(null);
  const recoverFocus = useRef(false);
  const destinations = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (number) => number === 1 || number === totalPages || Math.abs(number - page) <= 1,
  );

  useEffect(() => {
    if (recoverFocus.current) {
      recoverFocus.current = false;
      currentLink.current?.focus();
    }
  }, [page]);

  // Local demo state only; a real application owns URL/history and result loading.
  const navigate = (next: number, becomesUnavailable = false) => {
    return (event: React.MouseEvent<HTMLAnchorElement>) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      event.preventDefault();
      recoverFocus.current = becomesUnavailable && event.currentTarget === document.activeElement;
      setPage(next);
    };
  };
  return (
    <>
      <PaginationRoot aria-label="Pagination">
        <PaginationItem href={page > 1 ? '?page=1' : undefined} onClick={page > 1 ? navigate(1, true) : undefined}>
          First
        </PaginationItem>
        <PaginationPrevious
          href={page > 1 ? '?page=' + (page - 1) : undefined}
          onClick={page > 1 ? navigate(page - 1, page === 2) : undefined}
        >
          Previous
        </PaginationPrevious>
        {destinations.map((number, index) => (
          <Fragment key={number}>
            {index > 0 && number - (destinations[index - 1] ?? number) > 1 && <span data-vf-pagination-ellipsis>…</span>}
            <PaginationItem
              ref={page === number ? currentLink : undefined}
              href={'?page=' + number}
              aria-label={'Page ' + number}
              current={page === number}
              onClick={navigate(number)}
            >
              {number}
            </PaginationItem>
          </Fragment>
        ))}
        <PaginationNext
          href={page < totalPages ? '?page=' + (page + 1) : undefined}
          onClick={page < totalPages ? navigate(page + 1, page === totalPages - 1) : undefined}
        >
          Next
        </PaginationNext>
        <PaginationItem
          href={page < totalPages ? '?page=' + totalPages : undefined}
          onClick={page < totalPages ? navigate(totalPages, true) : undefined}
        >
          Last
        </PaginationItem>
      </PaginationRoot>
      <p role="status">Showing result page {page} of {totalPages}.</p>
    </>
  );
}
const root = document.getElementById('root');
if (root) createRoot(root).render(<Example />);
