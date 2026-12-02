import { useEffect, useId, useRef, useState, type FormEvent, type MouseEvent, type Ref } from 'react';
import { Button } from '@vyrnforge/react/button';
import { Input } from '@vyrnforge/react/input';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { PaginationItem, PaginationNext, PaginationPrevious, PaginationRoot } from '@vyrnforge/react/pagination';

export interface PaginationOptions {
  total: number;
  page: number;
  windowed: boolean;
  neighbors: string;
  firstLast: boolean;
  boundaries: 'static' | 'omit';
  jump: boolean;
}

export const paginationDefaults: PaginationOptions = {
  total: 120,
  page: 50,
  windowed: true,
  neighbors: '2',
  firstLast: false,
  boundaries: 'static',
  jump: true,
};

// Application-owned window policy. Even a million pages require only the
// endpoints and a bounded neighborhood, not an array of every destination.
export function pageWindow(total: number, current: number, radius: number, windowed: boolean) {
  if (!windowed && total <= 50) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total]);
  for (let page = Math.max(1, current - radius); page <= Math.min(total, current + radius); page++) {
    pages.add(page);
  }
  const sorted = [...pages].sort((a, b) => a - b);
  // A single omitted page is more useful as a link than an ellipsis.
  return sorted.flatMap((page, i) => (i && page - sorted[i - 1] === 2 ? [page - 1, page] : [page]));
}

export function pageHref(page: number, total: number) {
  return '?page=' + page + (total === 10 ? '' : '&total=' + total);
}

interface PaginationDemoProps {
  options: PaginationOptions;
  onPageChange: (page: number) => void;
  hrefFor?: (page: number) => string;
  landmark?: string;
}

export function PaginationDemo({
  options,
  onPageChange,
  hrefFor = (page) => pageHref(page, options.total),
  landmark = 'Result pages',
}: PaginationDemoProps) {
  const { total, page, neighbors, windowed, firstLast, boundaries, jump } = options;
  const pages = pageWindow(total, page, Number(neighbors), windowed);
  const current = useRef<HTMLAnchorElement>(null);
  const recover = useRef(false);
  const jumpRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const [draft, setDraft] = useState(String(page));
  const [error, setError] = useState(false);
  useEffect(() => {
    setDraft(String(page));
    setError(false);
    if (recover.current) {
      recover.current = false;
      current.current?.focus();
    }
  }, [page, total]);

  function select(next: number, restoreFocus = false) {
    if (next === page) {
      if (restoreFocus) current.current?.focus();
      return;
    }
    recover.current = restoreFocus;
    onPageChange(next);
  }

  function navigate(next: number, disappears = false) {
    return (event: MouseEvent<HTMLAnchorElement>) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      event.preventDefault();
      select(next, disappears && event.currentTarget === event.currentTarget.ownerDocument.activeElement);
    };
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = jumpRef.current?.valueAsNumber;
    if (value === undefined || !Number.isInteger(value) || value < 1 || value > total) {
      setError(true);
      jumpRef.current?.focus();
      return;
    }
    setError(false);
    select(value, true);
  }

  const edge = (
    Part: typeof PaginationItem | typeof PaginationPrevious | typeof PaginationNext,
    label: string,
    next: number,
  ) => {
    const available = next >= 1 && next <= total;
    if (!available && boundaries === 'omit') return null;
    return (
      <Part
        href={available ? hrefFor(next) : undefined}
        onClick={available ? navigate(next, next === 1 || next === total) : undefined}
      >
        {label}
      </Part>
    );
  };

  return (
    <Flow gap="sm" style={{ minInlineSize: 0, inlineSize: '100%' }}>
      <Text as="p" role="status" variant="body-sm">
        Showing result page {page} of {total}.
      </Text>
      <PaginationRoot aria-label={landmark}>
        {firstLast && edge(PaginationItem, 'First', page === 1 ? 0 : 1)}
        {edge(PaginationPrevious, 'Previous', page - 1)}
        {pages.map((number, i) => (
          <PageDestination
            key={number}
            number={number}
            gap={i > 0 && number - pages[i - 1] > 1}
            current={number === page}
            currentRef={number === page ? current : undefined}
            href={hrefFor(number)}
            onClick={navigate(number)}
          />
        ))}
        {edge(PaginationNext, 'Next', page + 1)}
        {firstLast && edge(PaginationItem, 'Last', page === total ? total + 1 : total)}
      </PaginationRoot>
      {jump && (
        <Flow as="form" gap="xs" noValidate onSubmit={submit} aria-label="Jump to a result page">
          <Flow direction="inline" align="center" gap="sm" wrap="wrap">
            <label htmlFor={id}>
              <Text variant="body-sm">Go to page</Text>
            </label>
            <Input
              ref={jumpRef}
              id={id}
              name="page"
              type="number"
              inputMode="numeric"
              min={1}
              max={total}
              step={1}
              required
              value={draft}
              aria-invalid={error || undefined}
              aria-describedby={id + '-range'}
              style={{ inlineSize: '7rem', maxInlineSize: '100%' }}
              onChange={(event) => {
                setDraft(event.currentTarget.value);
                setError(false);
              }}
            />
            <Button type="submit" variant="secondary">
              Go
            </Button>
          </Flow>
          <Text
            as="p"
            id={id + '-range'}
            variant="body-sm"
            tone={error ? 'danger' : 'secondary'}
            role={error ? 'alert' : undefined}
          >
            {error ? 'Enter a whole page number from 1 to ' + total + '.' : 'Choose any page from 1 to ' + total + '.'}
          </Text>
        </Flow>
      )}
    </Flow>
  );
}

function PageDestination({
  number,
  gap,
  current,
  currentRef,
  href,
  onClick,
}: {
  number: number;
  gap: boolean;
  current: boolean;
  currentRef?: Ref<HTMLAnchorElement>;
  href: string;
  onClick: (event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <>
      {gap && (
        <span data-vf-pagination-ellipsis aria-hidden="true">
          …
        </span>
      )}
      <PaginationItem ref={currentRef} href={href} aria-label={'Page ' + number} current={current} onClick={onClick}>
        {number}
      </PaginationItem>
    </>
  );
}

// Consumer example: state is local here; a real application owns result
// loading, URL synchronization, history and localized labels.
export function Example({
  initial = paginationDefaults,
  landmark,
}: {
  initial?: PaginationOptions;
  landmark?: string;
}) {
  const [page, setPage] = useState(initial.page);
  return <PaginationDemo options={{ ...initial, page }} onPageChange={setPage} landmark={landmark} />;
}
