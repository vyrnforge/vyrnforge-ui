import * as React from 'react';
import { useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { tokenStyle } from '@vyrnforge/react';
import { AppShell, AppShellHeader, AppShellBody, AppShellNavigation, AppShellMain, AppShellFooter } from '@vyrnforge/react/app-shell';
import { SideNav, SideNavList, SideNavItem, SideNavLink } from '@vyrnforge/react/side-nav';
import { DrawerRoot, DrawerTitle, DrawerBody, DrawerClose } from '@vyrnforge/react/drawer';
import { Button } from '@vyrnforge/react/button';
import { Input } from '@vyrnforge/react/input';
import { Text } from '@vyrnforge/react/text';
import { SvgIcon } from '@vyrnforge/react/icon';

const destinations = [
  {
    "id": "home",
    "label": "Overview",
    "path": "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    "primary": true,
    "description": "Keep an unfinished note while resizing."
  },
  {
    "id": "projects",
    "label": "Projects",
    "path": "M3 7V5h6l2 3h10v11H3z",
    "primary": true,
    "description": "Organize work that belongs to this workspace."
  },
  {
    "id": "inbox",
    "label": "Inbox",
    "path": "M3 5h18v14H3z M3 6l9 7 9-7",
    "primary": true,
    "description": "Review messages and updates."
  },
  {
    "id": "reports",
    "label": "Reports",
    "path": "M4 20V10h4v10 M10 20V4h4v16 M16 20v-7h4v7",
    "primary": false,
    "description": "Open reports through All destinations when space is constrained."
  },
  {
    "id": "settings",
    "label": "Settings",
    "path": "M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2.1 2.1 M16.3 16.3l2.1 2.1 M18.4 5.6l-2.1 2.1 M7.7 16.3l-2.1 2.1 M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8",
    "primary": false,
    "description": "Adjust workspace preferences."
  }
] as const;
const activity = [
  "Review workspace overview",
  "Check project assignments",
  "Review team updates",
  "Review incoming messages",
  "Plan the next milestone",
  "Confirm report access",
  "Check workspace preferences",
  "Record a follow-up note",
  "Review upcoming work",
  "Organize completed tasks"
] as const;
type Destination = typeof destinations[number]['id'];
type Mode = 'expanded' | 'compact' | 'mobile' | 'drawer' | 'none';
type FocusRequest = { kind: 'destination'; id: Destination } | { kind: 'heading' };

export interface WorkspaceOptions {
  navigation: 'adaptive' | 'rail' | 'compact' | 'bottom' | 'drawer' | 'none';
  railSide: 'start' | 'end';
  header: boolean;
  headerLabel: string;
  footer: boolean;
  footerLabel: string;
  scroll: 'bounded' | 'flow';
  railWidth: string;
  gap: string;
  gutter: string;
  contentWidth: string;
  mobileBelow: number;
  expandedFrom: number;
}
// The source generator replaces this example-owned default object, not component props.
export const workspaceDefaults: WorkspaceOptions = {
  "navigation": "adaptive",
  "railSide": "start",
  "header": true,
  "headerLabel": "Workspace",
  "footer": true,
  "footerLabel": "Workspace status · Drafts remain in this example.",
  "scroll": "bounded",
  "railWidth": "14rem",
  "gap": "1rem",
  "gutter": "1rem",
  "contentWidth": "100%",
  "mobileBelow": 38,
  "expandedFrom": 56
};

const labelFor = (id: Destination) => destinations.find(item => item.id === id)?.label ?? '';

export function AdaptiveWorkspace({ options = workspaceDefaults, embedded = false, report }: { options?: WorkspaceOptions; embedded?: boolean; report?: (name: string, payload?: Record<string, unknown>) => void } = {}) {
  const instanceId = useId();
  const prefix = embedded ? 'adaptive-workspace-' + instanceId.replace(/[^a-zA-Z0-9_-]/g, '') : 'adaptive-workspace';
  const hrefFor = (id: Destination) => '#' + prefix + '-' + id;
  const readRoute = () => embedded || typeof window === 'undefined' ? undefined : destinations.find(item => hrefFor(item.id) === window.location.hash)?.id;
  const drawerId = prefix + '-drawer';
  const rootRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const drawerInitialFocusRef = useRef<HTMLAnchorElement>(null);
  const modeRef = useRef<Mode>('expanded');
  const pendingFocus = useRef<FocusRequest | null>(null);
  const [mode, setMode] = useState<Mode>('expanded');
  const [reflow, setReflow] = useState<'narrow' | 'short' | undefined>();
  const [current, setCurrent] = useState<Destination>(() => readRoute() ?? 'home');
  const [open, setOpen] = useState(false);
  const [focusLabel, setFocusLabel] = useState<Destination | null>(null);
  const [draft, setDraft] = useState('');
  const currentRef = useRef(current);
  currentRef.current = current;

  function restoreFocus() {
    const root = rootRef.current;
    const request = pendingFocus.current;
    if (!root || !request || root.querySelector('dialog')?.open) return;
    pendingFocus.current = null;
    const heading = root.querySelector<HTMLElement>('[data-adaptive-panel="' + currentRef.current + '"] h2');
    if (request.kind === 'heading') {
      heading?.focus();
      return;
    }
    const link = root.querySelector<HTMLAnchorElement>('[data-adaptive-nav] [data-adaptive-destination="' + request.id + '"]');
    if (link) {
      link.focus({ preventScroll: true });
      if (modeRef.current === 'compact') setFocusLabel(request.id);
    } else if (modeRef.current === 'mobile' || modeRef.current === 'drawer') {
      openerRef.current?.focus({ preventScroll: true });
    } else {
      heading?.focus();
    }
  }

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const dialog = root.querySelector('dialog');
    const syncSize = () => {
      const rem = Number.parseFloat(getComputedStyle(root.ownerDocument.documentElement).fontSize);
      const width = root.clientWidth / rem;
      // Application preference never forces a rail into unusably narrow space.
      const adaptive: Mode = width < options.mobileBelow ? 'mobile' : width < options.expandedFrom ? 'compact' : 'expanded';
      const next: Mode = options.navigation === 'none' ? 'none' :
        options.navigation === 'drawer' ? 'drawer' :
        options.navigation === 'bottom' ? 'mobile' :
        adaptive === 'mobile' ? 'mobile' :
        options.navigation === 'compact' ? 'compact' :
        options.navigation === 'rail' ? 'expanded' : adaptive;
      setReflow(width < 14 ? 'narrow' : !embedded && window.innerHeight < 26 * rem ? 'short' : undefined);
      if (next === modeRef.current) return;
      const active = root.ownerDocument.activeElement;
      const destination = active?.closest<HTMLElement>('[data-adaptive-destination]')?.dataset.adaptiveDestination;
      const id = destinations.find(item => item.id === destination)?.id;
      if (id || active === openerRef.current || dialog?.open) {
        pendingFocus.current = { kind: 'destination', id: id ?? currentRef.current };
      }
      modeRef.current = next;
      setFocusLabel(null);
      if (next !== 'mobile' && next !== 'drawer') setOpen(false);
      report?.('Navigation mode changed', { mode: next });
      setMode(next);
    };
    // Let the public Drawer finish its native restoration before a cross-surface handoff.
    const afterClose = () => queueMicrotask(restoreFocus);
    dialog?.addEventListener('close', afterClose);
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(syncSize);
    observer?.observe(root);
    window.addEventListener('resize', syncSize);
    syncSize();
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', syncSize);
      dialog?.removeEventListener('close', afterClose);
    };
  }, [options.navigation, options.mobileBelow, options.expandedFrom, embedded]);

  useLayoutEffect(() => {
    restoreFocus();
  }, [mode, current, open]);

  useEffect(() => {
    if (embedded) return;
    const read = () => {
      const id = readRoute();
      if (!id || id === currentRef.current) return;
      pendingFocus.current = { kind: 'heading' };
      setCurrent(id);
      setOpen(false);
    };
    window.addEventListener('popstate', read);
    window.addEventListener('hashchange', read);
    return () => {
      window.removeEventListener('popstate', read);
      window.removeEventListener('hashchange', read);
    };
  }, [embedded]);

  function navigate(event: MouseEvent<HTMLAnchorElement>, id: Destination) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
      event.currentTarget.target === '_blank' || event.currentTarget.hasAttribute('download')) return;
    event.preventDefault();
    if (!embedded && window.location.hash !== hrefFor(id)) window.history.pushState({}, '', event.currentTarget.href);
    report?.('Destination changed', { destination: id });
    pendingFocus.current = { kind: 'heading' };
    if (id === current && !open) {
      restoreFocus();
      return;
    }
    setCurrent(id);
    setOpen(false);
  }

  function navigation(surface: 'rail' | 'bottom' | 'drawer') {
    const compact = surface === 'rail' && mode === 'compact';
    const mobile = surface === 'bottom';
    const modal = surface === 'drawer';
    const items = mobile ? destinations.filter(item => item.primary) : destinations;
    return (
      <SideNav aria-label={modal ? 'All workspace destinations' : 'Workspace destinations'}
        data-adaptive-nav={modal ? undefined : ''} collapsed={compact} layout={mobile ? 'bottom' : 'standard'}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocusLabel(null); }}>
        <SideNavList>
          {items.map(item => (
            <SideNavItem key={item.id}>
              <SideNavLink href={hrefFor(item.id)} title={item.label} current={current === item.id}
                data-adaptive-destination={item.id} ref={modal && current === item.id ? drawerInitialFocusRef : undefined}
                leading={<SvgIcon viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}><path d={item.path} /></SvgIcon>}
                onFocus={() => { if (compact) setFocusLabel(item.id); }}
                onClick={event => navigate(event, item.id)}>
                {item.label}
              </SideNavLink>
            </SideNavItem>
          ))}
        </SideNavList>
      </SideNav>
    );
  }

  const MainRegion = embedded ? 'div' : AppShellMain;
  const rail = mode === 'expanded' || mode === 'compact';
  const hasDrawer = mode === 'mobile' || mode === 'drawer';
  const opener = <Button ref={openerRef} type="button" variant="secondary" data-adaptive-more="" hidden={!hasDrawer}
    aria-controls={drawerId} aria-expanded={open} onClick={() => { setOpen(true); report?.('Drawer opened'); }}>All destinations</Button>;

  return (
    <AppShell ref={rootRef} data-adaptive-shell="" data-adaptive-mode={mode} data-adaptive-reflow={reflow}
      data-workspace-flow={options.scroll === 'flow' ? '' : undefined} data-workspace-embedded={embedded ? '' : undefined}
      data-workspace-rail-side={options.railSide}
      style={tokenStyle({ appShell: {
        navigationInlineSize: mode === 'compact' ? '4rem' : options.railWidth,
        gap: options.gap, gutter: options.gutter, blockPadding: options.gutter, maxInlineSize: options.contentWidth,
      } })}>
      {options.header ? <AppShellHeader data-adaptive-header="">
        <div data-adaptive-header-copy="">
          <Text as="strong" variant="label-md">{options.headerLabel || "Workspace"}</Text>
          <Text as="span" data-adaptive-caption="">Current: {labelFor(current)}</Text>
          <Text as="span" data-adaptive-focus-label="" hidden={mode !== 'compact' || focusLabel === null}>
            {focusLabel === null ? '' : 'Navigation: ' + labelFor(focusLabel)}
          </Text>
        </div>
        {opener}
      </AppShellHeader> : null}
      <AppShellBody data-adaptive-body="">
        <AppShellNavigation data-adaptive-rail="" hidden={!rail}>
          {rail ? navigation('rail') : null}
        </AppShellNavigation>
        <MainRegion {...(embedded ? { 'data-vf-app-shell-main': '', role: 'region', 'aria-label': 'Workspace content' } : {})}>
          {!options.header ? opener : null}
          {!options.header && mode === 'compact' && focusLabel ? <Text as="p">Navigation: {labelFor(focusLabel)}</Text> : null}
          {destinations.map(item => (
            <section key={item.id} data-adaptive-panel={item.id} hidden={current !== item.id}>
              <Text as="h2" variant="heading-sm" id={hrefFor(item.id).slice(1)} tabIndex={-1}>{item.label}</Text>
              <Text as="p">{item.description}</Text>
              {item.id === 'home' ? <>
                <div data-adaptive-draft="">
                  <label htmlFor={prefix + "-note"}>Draft note</label>
                  <Input id={prefix + "-note"} value={draft} onChange={event => setDraft(event.currentTarget.value)} />
                </div>
                <Text as="h3" variant="title-lg">Workspace activity</Text>
                <ul data-adaptive-activity="">{activity.map(task => <li key={task}>{task}</li>)}</ul>
              </> : null}
            </section>
          ))}
        </MainRegion>
      </AppShellBody>
      {options.footer || mode === 'mobile' ? <AppShellFooter data-adaptive-footer="">
        {options.footer ? <Text as="p" data-adaptive-status="">{options.footerLabel}</Text> : null}
        <div data-adaptive-bottom="">{mode === 'mobile' ? navigation('bottom') : null}</div>
      </AppShellFooter> : null}
      <DrawerRoot id={drawerId} placement={options.railSide} open={open} onOpenChange={setOpen} initialFocusRef={drawerInitialFocusRef}>
        <DrawerTitle data-vf-text="" data-vf-text-variant="heading-sm">All workspace destinations</DrawerTitle>
        <DrawerBody>{navigation('drawer')}</DrawerBody>
        <DrawerClose data-vf-button="" data-vf-variant="secondary">Close navigation</DrawerClose>
      </DrawerRoot>
    </AppShell>
  );
}
