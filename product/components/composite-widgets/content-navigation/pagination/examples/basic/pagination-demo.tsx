import * as React from 'react';
import { useEffect, useId, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { Icon } from '@vyrnforge/react/icon';
import { chevronLeftIcon } from '@vyrnforge/icons/chevron-left';
import { chevronRightIcon } from '@vyrnforge/icons/chevron-right';
import { arrowRightIcon } from '@vyrnforge/icons/arrow-right';
import { moreHorizontalIcon } from '@vyrnforge/icons/more-horizontal';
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
  presentation: 'adaptive' | 'numbered' | 'compact';
  navigation: 'icons' | 'text' | 'both';
  appearance: 'minimal' | 'outlined';
}

export const paginationDefaults: PaginationOptions = {
  total: 120,
  page: 50,
  windowed: true,
  neighbors: '2',
  firstLast: false,
  boundaries: 'static',
  jump: 'range',
  presentation: 'adaptive',
  navigation: 'icons',
  appearance: 'minimal',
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
  const { total, page, neighbors, windowed, firstLast, boundaries, jump, presentation, navigation, appearance } =
    options;
  const compactInput = useRef<HTMLInputElement>(null);
  const layout = jump === 'static' || (jump === 'direct' && presentation === 'adaptive') ? 'numbered' : presentation;
  const pages = pageWindow(total, page, Number(neighbors), windowed);
  const current = useRef<HTMLAnchorElement>(null);
  const recover = useRef(false);
  useEffect(() => {
    if (recover.current) {
      recover.current = false;
      if (current.current?.getClientRects().length) current.current.focus();
      else compactInput.current?.focus();
    }
  }, [page, total]);

  function select(next: number, restoreFocus = false) {
    if (next === page) {
      if (restoreFocus) {
        if (current.current?.getClientRects().length) current.current.focus();
        else compactInput.current?.focus();
      }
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
    const backwards = label === 'Previous' || label === 'First';
    const double = label === 'First' || label === 'Last';
    const glyph = backwards ? chevronLeftIcon : chevronRightIcon;
    return (
      <Part
        aria-label={label}
        title={navigation === 'icons' ? label + ' page' : undefined}
        href={available ? hrefFor(next) : undefined}
        onClick={available ? navigate(next, next === 1 || next === total) : undefined}
      >
        {navigation !== 'text' && (
          <span data-vf-pagination-directional="" aria-hidden="true" style={{ display: 'inline-flex' }}>
            <Icon icon={glyph} />
            {double && <Icon icon={glyph} style={{ marginInlineStart: '-0.75rem' }} />}
          </span>
        )}
        {navigation !== 'icons' && label}
      </Part>
    );
  };

  return (
    <Flow gap="sm" style={{ minInlineSize: 0, inlineSize: '100%' }}>
      <Text as="p" role="status" variant="body-sm" tone="secondary">
        Showing result page {page} of {total}.
      </Text>
      <PaginationRoot
        aria-label={landmark}
        data-vf-pagination-presentation={layout}
        data-vf-pagination-appearance={appearance}
      >
        {firstLast && edge(PaginationItem, 'First', page === 1 ? 0 : 1)}
        {edge(PaginationPrevious, 'Previous', page - 1)}
        <div data-vf-pagination-numbered="">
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
        </div>
        {layout !== 'numbered' && (
          <div data-vf-pagination-compact="">
            <JumpForm
              key={page + '-' + total}
              start={1}
              end={total}
              initial={String(page)}
              onSelect={(next) => select(next, true)}
              inputRef={compactInput}
              mode="compact"
            />
          </div>
        )}
        {edge(PaginationNext, 'Next', page + 1)}
        {firstLast && edge(PaginationItem, 'Last', page === total ? total + 1 : total)}
      </PaginationRoot>
      {jump === 'direct' && layout !== 'compact' && (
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

function JumpForm({
  start,
  end,
  initial = '',
  onSelect,
  inputRef,
  mode = 'inline',
}: {
  start: number;
  end: number;
  initial?: string;
  onSelect: (page: number) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  mode?: 'inline' | 'popup' | 'compact';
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
        {mode === 'inline' && (
          <label htmlFor={id}>
            <Text variant="body-sm">Go to page</Text>
          </label>
        )}
        <Input
          ref={ref}
          id={id}
          aria-label={mode === 'inline' ? undefined : 'Go to page'}
          placeholder={mode === 'popup' ? start + '–' + end : undefined}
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
          style={{ inlineSize: mode === 'compact' ? '5rem' : '7rem', maxInlineSize: '100%' }}
          onChange={(event) => {
            setDraft(event.currentTarget.value);
            setError(false);
          }}
        />
        {mode === 'compact' && (
          <Text variant="body-sm" tone="secondary">
            / {end}
          </Text>
        )}
        <Button
          type="submit"
          variant={mode === 'popup' ? 'primary' : 'ghost'}
          iconOnly
          aria-label="Go"
          title="Go to page"
        >
          <span data-vf-pagination-directional="" aria-hidden="true">
            <Icon icon={arrowRightIcon} />
          </span>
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

function PageRange({ start, end, onSelect }: { start: number; end: number; onSelect: (page: number) => void }) {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const range = start + '–' + end;
  return (
    <PopoverRoot open={open} onOpenChange={setOpen} placement="bottom">
      <PopoverTrigger
        data-vf-pagination-range=""
        data-vf-button=""
        data-vf-variant="ghost"
        data-vf-size="md"
        data-vf-icon-only=""
        aria-label={'Jump to pages ' + range}
        title={'Jump to pages ' + range}
      >
        <Icon icon={moreHorizontalIcon} />
      </PopoverTrigger>
      <PopoverContent
        aria-label={'Pages ' + range}
        style={{ inlineSize: 'max-content', maxInlineSize: 'min(16rem, calc(100vw - 1rem))' }}
        onToggle={(event) => {
          if (event.target === event.currentTarget && event.currentTarget.matches(':popover-open'))
            input.current?.focus();
        }}
      >
        <Flow gap="xs">
          <Flow direction="inline" align="center" justify="space-between" gap="xs">
            <Text variant="body-sm" as="p">
              Jump to page
            </Text>
            <Text variant="body-sm" tone="secondary">
              {range}
            </Text>
          </Flow>
          {open && (
            <JumpForm
              start={start}
              end={end}
              onSelect={(page) => {
                setOpen(false);
                onSelect(page);
              }}
              inputRef={input}
              mode="popup"
            />
          )}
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
