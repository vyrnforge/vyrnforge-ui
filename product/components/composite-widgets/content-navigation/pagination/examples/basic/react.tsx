import { createRoot } from 'react-dom/client';
import { PaginationItem, PaginationNext, PaginationPrevious, PaginationRoot } from '@vyrnforge/react/pagination';
import { Fragment, useEffect, useRef, useState } from 'react';

function initialTotal() {
  if (typeof window === 'undefined') return 10;
  const requested = Number(new URLSearchParams(window.location.search).get('total'));
  return [5, 10, 20].includes(requested) ? requested : 10;
}

function initialPage(totalPages: number) {
  if (typeof window === 'undefined') return 2;
  const requested = Number(new URLSearchParams(window.location.search).get('page'));
  return Number.isInteger(requested) && requested >= 1 && requested <= totalPages ? requested : 2;
}

export function Example() {
  const [totalPages] = useState(initialTotal);
  const [page, setPage] = useState(() => initialPage(totalPages));
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);
  const hrefFor = (number: number) => '?page=' + number + (totalPages === 10 ? '' : '&total=' + totalPages);
  const currentLink = useRef<HTMLAnchorElement>(null);
  const recoverFocus = useRef(false);
  const hasPrevious = page > 1;
  const hasNext = page < totalPages;
  const destinations = pages.filter((number) => {
    return number === 1 || number === totalPages || Math.abs(number - page) <= 1;
  });

  useEffect(() => {
    if (recoverFocus.current) {
      recoverFocus.current = false;
      currentLink.current?.focus();
    }
  }, [page]);

  // Local demo state with direct-link initialization; the consumer owns history and result loading.
  function navigate(next: number, becomesUnavailable = false) {
    return (event: React.MouseEvent<HTMLAnchorElement>) => {
      const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
      if (event.defaultPrevented || event.button !== 0 || modified) return;
      event.preventDefault();
      recoverFocus.current = becomesUnavailable && event.currentTarget === document.activeElement;
      setPage(next);
    };
  }

  const firstHref = hasPrevious ? hrefFor(1) : undefined;
  const lastHref = hasNext ? hrefFor(totalPages) : undefined;
  const previousHref = hasPrevious ? hrefFor(page - 1) : undefined;
  const nextHref = hasNext ? hrefFor(page + 1) : undefined;
  const firstAction = hasPrevious ? navigate(1, true) : undefined;
  const lastAction = hasNext ? navigate(totalPages, true) : undefined;
  const previousAction = hasPrevious ? navigate(page - 1, page === 2) : undefined;
  const nextAction = hasNext ? navigate(page + 1, page === totalPages - 1) : undefined;

  return (
    <>
      <PaginationRoot aria-label="Pagination">
        <PaginationItem href={firstHref} onClick={firstAction}>
          First
        </PaginationItem>
        <PaginationPrevious href={previousHref} onClick={previousAction}>
          Previous
        </PaginationPrevious>
        {destinations.map((number, index) => {
          const previous = destinations[index - 1] ?? number;
          const gap = number - previous > 1;
          return (
            <Fragment key={number}>
              {gap && <span data-vf-pagination-ellipsis>…</span>}
              <PaginationItem
                ref={page === number ? currentLink : undefined}
                href={hrefFor(number)}
                aria-label={'Page ' + number}
                current={page === number}
                onClick={navigate(number)}
              >
                {number}
              </PaginationItem>
            </Fragment>
          );
        })}
        <PaginationNext href={nextHref} onClick={nextAction}>
          Next
        </PaginationNext>
        <PaginationItem href={lastHref} onClick={lastAction}>
          Last
        </PaginationItem>
      </PaginationRoot>
      <p role="status">
        Showing result page {page} of {totalPages}.
      </p>
    </>
  );
}
const root = document.getElementById('root');
if (root) createRoot(root).render(<Example />);
