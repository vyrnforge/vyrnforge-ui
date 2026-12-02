import * as React from 'react';
import { useEffect, useId, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { Icon } from '@vyrnforge/react/icon';
import { chevronLeftIcon } from '@vyrnforge/icons/chevron-left';
import { chevronRightIcon } from '@vyrnforge/icons/chevron-right';
import { arrowRightIcon } from '@vyrnforge/icons/arrow-right';
import { moreHorizontalIcon } from '@vyrnforge/icons/more-horizontal';
import { closeIcon } from '@vyrnforge/icons/close';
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
  jump: 'inline' | 'static';
  presentation: 'adaptive' | 'numbered' | 'compact';
  navigation: 'icons' | 'text' | 'both';
  appearance: 'minimal' | 'outlined';
}

export const paginationDefaults: PaginationOptions = {
  total: 120,
  page: 50,
  windowed: true,
  neighbors: '1',
  firstLast: false,
  boundaries: 'static',
  jump: 'inline',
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
  const input = useRef<HTMLInputElement>(null);
  const current = useRef<HTMLAnchorElement>(null);
  const leading = useRef<HTMLButtonElement>(null);
  const trailing = useRef<HTMLButtonElement>(null);
  const [editing, setEditing] = useState<'leading' | 'trailing' | null>(null);
  const pendingFocus = useRef<'editor' | 'current' | 'leading' | 'trailing' | null>(null);
  const layout = jump === 'static' ? 'numbered' : editing ? 'compact' : presentation;
  const pages = pageWindow(total, page, Number(neighbors), windowed);

  useEffect(() => {
    const target = pendingFocus.current;
    pendingFocus.current = null;
    if (!target) return;
    if (target === 'editor' && input.current?.getClientRects().length) {
      input.current.focus();
      input.current.select();
      return;
    }
    const trigger = target === 'leading' ? leading.current : target === 'trailing' ? trailing.current : null;
    if (trigger?.getClientRects().length) trigger.focus();
    else if (current.current?.getClientRects().length) current.current.focus();
    else input.current?.focus();
  }, [editing, page, total]);

  useEffect(() => {
    if (jump === 'static') setEditing(null);
  }, [jump]);

  function begin(side: 'leading' | 'trailing') {
    pendingFocus.current = 'editor';
    setEditing(side);
  }

  function cancel() {
    pendingFocus.current = editing;
    setEditing(null);
  }

  function select(next: number, restoreFocus = false) {
    if (editing) setEditing(null);
    if (next === page && !editing) {
      if (restoreFocus) {
        if (current.current?.getClientRects().length) current.current.focus();
        else input.current?.focus();
      }
      return;
    }
    pendingFocus.current = restoreFocus ? 'current' : null;
    if (next !== page) onPageChange(next);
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
        aria-disabled={available ? undefined : true}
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
    <Flow gap="sm" align="center" style={{ minInlineSize: 0, inlineSize: '100%' }}>
      <PaginationRoot
        aria-label={landmark}
        data-vf-pagination-presentation={layout}
        data-vf-pagination-appearance={appearance}
        style={{ maxInlineSize: '30rem', justifyContent: 'center', alignItems: 'flex-start' }}
      >
        {firstLast && edge(PaginationItem, 'First', page === 1 ? 0 : 1)}
        {edge(PaginationPrevious, 'Previous', page - 1)}
        <div data-vf-pagination-numbered="">
          {pages.map((number, i) => {
            const omitted = i > 0 && number - pages[i - 1] > 1;
            const side = number <= page ? 'leading' : 'trailing';
            return (
              <React.Fragment key={number}>
                {omitted &&
                  (jump === 'inline' ? (
                    <Button
                      ref={side === 'leading' ? leading : trailing}
                      type="button"
                      variant="ghost"
                      iconOnly
                      data-vf-pagination-range=""
                      aria-label={
                        side === 'leading'
                          ? 'Jump to any page, before current page'
                          : 'Jump to any page, after current page'
                      }
                      title="Jump to any page"
                      onClick={() => begin(side)}
                    >
                      <Icon icon={moreHorizontalIcon} />
                    </Button>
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
        {jump === 'inline' && (
          <div data-vf-pagination-compact="">
            <JumpForm
              key={page + '-' + total + '-' + (editing ?? 'compact')}
              total={total}
              initial={page}
              inputRef={input}
              editing={editing !== null}
              onCancel={cancel}
              onSelect={(next) => select(next, true)}
            />
          </div>
        )}
        {edge(PaginationNext, 'Next', page + 1)}
        {firstLast && edge(PaginationItem, 'Last', page === total ? total + 1 : total)}
      </PaginationRoot>
      <Text as="p" role="status" variant="body-sm" tone="secondary">
        Page {page} of {total}
      </Text>
    </Flow>
  );
}

function JumpForm({
  total,
  initial,
  inputRef,
  editing,
  onCancel,
  onSelect,
}: {
  total: number;
  initial: number;
  inputRef: React.RefObject<HTMLInputElement | null>;
  editing: boolean;
  onCancel: () => void;
  onSelect: (page: number) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState(String(initial));
  const [error, setError] = useState(false);
  const dirty = draft !== String(initial);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = inputRef.current?.valueAsNumber;
    if (value === undefined || !Number.isInteger(value) || value < 1 || value > total) {
      setError(true);
      inputRef.current?.focus();
      return;
    }
    setError(false);
    setDraft(String(value));
    onSelect(value);
  }

  return (
    <Flow
      as="form"
      gap="xs"
      noValidate
      onSubmit={submit}
      aria-label="Jump to a result page"
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        if (editing) onCancel();
        else {
          setDraft(String(initial));
          setError(false);
          inputRef.current?.focus();
        }
      }}
    >
      <Flow
        direction="inline"
        align="center"
        justify="center"
        gap="xs"
        wrap="wrap"
        style={{
          minBlockSize:
            'var(--vf-navigation-item-height, calc(var(--_vf-density-control-height-md, var(--vf-control-height-md)) + 0.25rem))',
        }}
      >
        {editing && (
          <Text variant="body-sm" tone="secondary">
            Go to
          </Text>
        )}
        <Input
          ref={inputRef}
          id={id}
          aria-label="Go to page"
          name="page"
          type="number"
          inputMode="numeric"
          min={1}
          max={total}
          step={1}
          required
          value={draft}
          aria-invalid={error || undefined}
          aria-describedby={error ? id + '-range' : undefined}
          style={{
            inlineSize: 'max(5rem, calc(' + String(total).length + 'ch + 2rem))',
            maxInlineSize: '100%',
            fontVariantNumeric: 'tabular-nums',
          }}
          onChange={(event) => {
            setDraft(event.currentTarget.value);
            setError(false);
          }}
        />
        <Text variant="body-sm" tone="secondary">
          / {total}
        </Text>
        {(editing || dirty) && (
          <Button type="submit" variant="primary" iconOnly aria-label="Go" title="Go to page">
            <span data-vf-pagination-directional="" aria-hidden="true">
              <Icon icon={arrowRightIcon} />
            </span>
          </Button>
        )}
        {editing && (
          <Button
            type="button"
            variant="ghost"
            iconOnly
            aria-label="Cancel page jump"
            title="Cancel"
            onClick={onCancel}
          >
            <Icon icon={closeIcon} />
          </Button>
        )}
      </Flow>
      {error && (
        <Text as="p" id={id + '-range'} variant="body-sm" tone="danger" role="alert">
          Enter a whole page number from 1 to {total}.
        </Text>
      )}
    </Flow>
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
