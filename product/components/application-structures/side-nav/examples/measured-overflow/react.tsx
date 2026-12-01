import { createRoot } from 'react-dom/client';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { SideNav, SideNavItem, SideNavLink, SideNavList } from '@vyrnforge/react/side-nav';

const destinations = [
  { id: 'home', label: 'Home' },
  { id: 'products', label: 'Products' },
  { id: 'solutions', label: 'Solutions' },
  { id: 'resources', label: 'Resources' },
  { id: 'support', label: 'Support' },
  { id: 'account', label: 'Account' },
];

function Example() {
  const id = useId();
  const primaryRef = useRef<HTMLUListElement>(null);
  const measureRef = useRef<HTMLUListElement>(null);
  const rootRef = useRef<HTMLElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  const countRef = useRef(destinations.length);
  const restoreRef = useRef<string | null>(null);
  const [count, setCount] = useState(destinations.length);
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('home');
  const hasOverflow = count < destinations.length;

  // Measure native CSS geometry. React, not the observer, owns the visible DOM.
  useEffect(() => {
    const primary = primaryRef.current;
    const row = measureRef.current;
    if (!primary || !row || typeof ResizeObserver === 'undefined') return;
    let frame = 0;
    let connected = true;
    const refresh = () => {
      frame = 0;
      if (!connected || !primary.isConnected || !primary.clientWidth) return;
      const widths = Array.from(row.children, child => child.getBoundingClientRect().width);
      const moreWidth = widths.pop() ?? 0;
      const gap = Number.parseFloat(getComputedStyle(primary).columnGap) || 0;
      const total = widths.reduce((sum, width) => sum + width, 0) + gap * Math.max(0, widths.length - 1);
      let next = widths.length;
      if (total > primary.clientWidth) {
        next = 0;
        let occupied = moreWidth;
        for (const width of widths) {
          if (occupied + gap + width > primary.clientWidth) break;
          occupied += gap + width;
          next++;
        }
      }
      const previous = countRef.current;
      if (previous === next) return;
      const active = primary.ownerDocument.activeElement;
      const focused = active instanceof HTMLElement ? active.dataset.destination : undefined;
      const index = destinations.findIndex(destination => destination.id === focused);
      if (index >= 0 && (index < previous) !== (index < next)) {
        restoreRef.current = focused ?? null;
        if (index >= next) setOpen(true);
      } else if (active === moreRef.current && next === destinations.length) {
        restoreRef.current = destinations.at(-1)?.id ?? null;
      }
      if (next === destinations.length) setOpen(false);
      countRef.current = next;
      setCount(next);
    };
    const schedule = () => {
      if (connected && !frame) frame = requestAnimationFrame(refresh);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(primary);
    observer.observe(row);
    for (const child of row.children) observer.observe(child);
    primary.ownerDocument.fonts?.ready.then(schedule);
    schedule();
    return () => {
      connected = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  useLayoutEffect(() => {
    const restore = restoreRef.current;
    if (!restore) return;
    restoreRef.current = null;
    const links = rootRef.current?.querySelectorAll<HTMLAnchorElement>('a[data-destination]');
    Array.from(links ?? []).find(link => link.dataset.destination === restore)?.focus({ preventScroll: true });
  }, [count, open]);

  const renderLink = (destination: (typeof destinations)[number], measurement = false) => (
    <SideNavItem key={destination.id} style={measurement ? { flex: 'none', inlineSize: 'max-content' } : { maxInlineSize: '100%' }}>
      <SideNavLink href={'#' + id + '-' + destination.id} current={current === destination.id}
        data-destination={measurement ? undefined : destination.id}
        onClick={measurement ? undefined : event => {
          if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          setCurrent(destination.id);
        }}>
        {destination.label}
      </SideNavLink>
    </SideNavItem>
  );

  return (
    <>
      <SideNav ref={rootRef} orientation="horizontal" aria-label="Adaptive website destinations"
        style={{ position: 'relative', inlineSize: '100%', maxInlineSize: '48rem' }}
        onKeyDown={event => {
          if (event.key !== 'Escape' || !open || !(event.target === moreRef.current || (event.target instanceof HTMLElement && event.target.closest('[data-overflow-destinations]')))) return;
          event.preventDefault();
          setOpen(false);
          moreRef.current?.focus();
        }}>
        <SideNavList ref={primaryRef} data-overflow-primary="">
          {destinations.slice(0, count).map(destination => renderLink(destination))}
          {hasOverflow && <SideNavItem>
            <button ref={moreRef} type="button" data-vf-side-nav-branch-trigger="" aria-expanded={open}
              aria-controls={id + '-overflow'} onClick={() => setOpen(value => !value)}>More</button>
          </SideNavItem>}
        </SideNavList>
        <div hidden={!hasOverflow || !open}>
          <SideNavList id={id + '-overflow'} data-overflow-destinations="">
            {destinations.slice(count).map(destination => renderLink(destination))}
          </SideNavList>
        </div>
        <div inert aria-hidden="true" style={{ position: 'absolute', insetInlineStart: 0, insetBlockStart: 0, inlineSize: 0, blockSize: 0, overflow: 'hidden', visibility: 'hidden', pointerEvents: 'none' }}>
          <SideNavList ref={measureRef} style={{ display: 'flex', flexWrap: 'nowrap', alignItems: 'center', inlineSize: 'max-content' }}>
            {destinations.map(destination => renderLink(destination, true))}
            <SideNavItem style={{ flex: 'none', inlineSize: 'max-content' }}>
              <button type="button" data-vf-side-nav-branch-trigger="">More</button>
            </SideNavItem>
          </SideNavList>
        </div>
      </SideNav>
      {destinations.map(destination => <div key={destination.id} id={id + '-' + destination.id} hidden={current !== destination.id}>{destination.label} destination</div>)}
    </>
  );
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<Example />);
