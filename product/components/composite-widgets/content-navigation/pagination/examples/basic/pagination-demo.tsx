import * as React from 'react';
import { useEffect, useId, useRef, useState, type FormEvent, type MouseEvent, type Ref } from 'react';
import { Button } from '@vyrnforge/react/button';
import { Input } from '@vyrnforge/react/input';
import { PopoverRoot, PopoverTrigger, PopoverContent } from '@vyrnforge/react/popover';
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
  jump: 'range' | 'direct' | 'static';
}

export const paginationDefaults: PaginationOptions = {
  total: 120,
  page: 50,
  windowed: true,
  neighbors: '2',
  firstLast: false,
  boundaries: 'static',
  jump: 'range',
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
  useEffect(() => {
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
      <Text as="p" role="status" variant="body-sm" tone="secondary">
        Showing result page {page} of {total}.
      </Text>
      <PaginationRoot aria-label={landmark}>
        {firstLast && edge(PaginationItem, 'First', page === 1 ? 0 : 1)}
        {edge(PaginationPrevious, 'Previous', page - 1)}
        {pages.map((number, i) => {
          const start = pages[i - 1] + 1;
          const end = number - 1;
          return (
            <React.Fragment key={number}>
              {i > 0 &&
                start <= end &&
                (jump === 'range' ? (
                  <PageRange
                    key={start + '-' + end}
                    start={start}
                    end={end}
                    hrefFor={hrefFor}
                    onSelect={(next) => select(next, true)}
                  />
                ) : (
                  <span data-vf-pagination-ellipsis aria-hidden="true">
                    …
                  </span>
                ))}
              <PaginationItem
                ref={number === page ? current : undefined}
                href={hrefFor(number)}
                aria-label={'Page ' + number}
                current={number === page}
                onClick={navigate(number)}
              >
                {number}
              </PaginationItem>
            </React.Fragment>
          );
        })}
        {edge(PaginationNext, 'Next', page + 1)}
        {firstLast && edge(PaginationItem, 'Last', page === total ? total + 1 : total)}
      </PaginationRoot>
      {jump === 'direct' && (
        <JumpForm
          key={page + '-' + total}
          start={1}
          end={total}
          initial={String(page)}
          onSelect={(next) => select(next, true)}
        />
      )}
    </Flow>
  );
}

// Never enumerate a huge omitted range. Small ranges expose every page;
// large ranges expose at most twelve evenly spaced destinations and exact input.
export function rangeDestinations(start: number, end: number) {
  const count = Math.min(12, end - start + 1);
  return Array.from({ length: count }, (_, i) =>
    count === 1 ? start : Math.round(start + (i * (end - start)) / (count - 1)),
  );
}

function JumpForm({
  start,
  end,
  initial = '',
  onSelect,
  inputRef,
}: {
  start: number;
  end: number;
  initial?: string;
  onSelect: (page: number) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}) {
  const fallback = useRef<HTMLInputElement>(null);
  const ref = inputRef ?? fallback;
  const id = useId();
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = ref.current?.valueAsNumber;
    if (value === undefined || !Number.isInteger(value) || value < start || value > end) {
      setError(true);
      ref.current?.focus();
      return;
    }
    setError(false);
    onSelect(value);
  }
  return (
    <Flow as="form" gap="xs" noValidate onSubmit={submit} aria-label="Jump to a result page">
      <Flow direction="inline" align="center" gap="sm" wrap="wrap">
        <label htmlFor={id}>
          <Text variant="body-sm">Go to page</Text>
        </label>
        <Input
          ref={ref}
          id={id}
          name="page"
          type="number"
          inputMode="numeric"
          min={start}
          max={end}
          step={1}
          required
          value={draft}
          aria-invalid={error || undefined}
          aria-describedby={error ? id + '-range' : undefined}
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
      {error && (
        <Text as="p" id={id + '-range'} variant="body-sm" tone="danger" role="alert">
          Enter a whole page number from {start} to {end}.
        </Text>
      )}
    </Flow>
  );
}

function PageRange({
  start,
  end,
  hrefFor,
  onSelect,
}: {
  start: number;
  end: number;
  hrefFor: (page: number) => string;
  onSelect: (page: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const title = useId();
  const pages = rangeDestinations(start, end);
  const range = start + '–' + end;
  function choose(page: number) {
    setOpen(false);
    onSelect(page);
  }
  return (
    <PopoverRoot open={open} onOpenChange={setOpen} placement="bottom">
      <PopoverTrigger
        data-vf-button=""
        data-vf-variant="ghost"
        data-vf-size="md"
        data-vf-icon-only=""
        aria-label={'Jump to pages ' + range}
        style={{
          minBlockSize: 'var(--vf-navigation-item-height, 2.75rem)',
          minInlineSize: 'var(--vf-navigation-item-height, 2.75rem)',
        }}
      >
        <span aria-hidden="true">…</span>
      </PopoverTrigger>
      <PopoverContent
        aria-labelledby={title}
        style={{ inlineSize: '20rem', maxInlineSize: 'min(24rem, calc(100vw - 1rem))' }}
        onToggle={(event) => {
          if (event.target === event.currentTarget && event.currentTarget.matches(':popover-open'))
            input.current?.focus();
        }}
      >
        <Flow gap="sm">
          <Text as="h3" id={title} variant="body-md">
            Pages {range}
          </Text>
          {open && <JumpForm start={start} end={end} onSelect={choose} inputRef={input} />}
          <Text tone="secondary" variant="body-sm">
            {end - start + 1 <= 12 ? 'All omitted pages' : 'Quick destinations'}
          </Text>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(3.5rem, 100%), 1fr))',
              gap: 'var(--vf-space-xs)',
            }}
          >
            {pages.map((page) => (
              <PaginationItem
                key={page}
                href={hrefFor(page)}
                aria-label={'Page ' + page}
                onClick={(event) => {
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
                  choose(page);
                }}
              >
                {page}
              </PaginationItem>
            ))}
          </div>
        </Flow>
      </PopoverContent>
    </PopoverRoot>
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
