import * as React from 'react';
import { useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { ThemeScope, tokenStyle } from '@vyrnforge/react';
import { AppShell, AppShellHeader, AppShellBody, AppShellNavigation, AppShellMain, AppShellFooter } from '@vyrnforge/react/app-shell';
import { SideNav, SideNavGroup, SideNavGroupLabel, SideNavList, SideNavItem, SideNavLink } from '@vyrnforge/react/side-nav';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { Select } from '@vyrnforge/react/select';
import { Autocomplete } from '@vyrnforge/react/combobox';
import { DialogRoot, DialogHeader, DialogTitle, DialogBody, DialogFooter, DialogClose } from '@vyrnforge/react/dialog';
import { Alert } from '@vyrnforge/react/alert';
import { Loading, LoadingIndicator } from '@vyrnforge/react/loading';
import { DrawerRoot, DrawerTitle, DrawerBody, DrawerClose } from '@vyrnforge/react/drawer';
import { Button } from '@vyrnforge/react/button';
import { Input } from '@vyrnforge/react/input';
import { Text } from '@vyrnforge/react/text';
import { StatusIndicator } from '@vyrnforge/react/status-indicator';
import { Progress } from '@vyrnforge/react/progress';
import { DisclosureRoot, DisclosureTrigger, DisclosurePanel } from '@vyrnforge/react/disclosure';
import { AutoGrid, Flow } from '@vyrnforge/react/layout';
import { SvgIcon } from '@vyrnforge/react/icon';
import { Checkbox } from '@vyrnforge/react/checkbox';
import { Link } from '@vyrnforge/react/link';
import { SearchFieldRoot, SearchFieldInput, SearchFieldClear } from '@vyrnforge/react/search-field';
import { PaginationNext, PaginationPrevious, PaginationRoot } from '@vyrnforge/react/pagination';
import { TabsRoot, TabsList, TabsTab, TabsPanel } from '@vyrnforge/react/tabs';
import { MenubarRoot, MenubarMenu, MenubarTrigger, MenubarContent, MenubarItem } from '@vyrnforge/react/menubar';
import { MenuRoot, MenuTrigger, MenuContent, MenuItem } from '@vyrnforge/react/menu';
import { ContextMenuRoot, ContextMenuTrigger, ContextMenuContent, ContextMenuItem } from '@vyrnforge/react/context-menu';

const destinations = [
  {
    "id": "home",
    "label": "Overview",
    "path": "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    "primary": true,
    "description": "Review your projects, incoming work and upcoming milestones."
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
    "description": "Monitor project activity and record review progress."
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
  "footerLabel": "Local preview · No live data",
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
  const [narrowWorkspace, setNarrowWorkspace] = useState(false);
  const [reflow, setReflow] = useState<'narrow' | 'short' | undefined>();
  const [current, setCurrent] = useState<Destination>('home');
  const [open, setOpen] = useState(false);
  const [focusLabel, setFocusLabel] = useState<Destination | null>(null);
  const [draft, setDraft] = useState('');
  const [reviewedRecords, setReviewedRecords] = useState<Set<number>>(() => new Set());
  const [command, setCommand] = useState('');
  const [reportState, setReportState] = useState<'ready' | 'loading' | 'error' | 'empty'>('ready');
  const [appearance, setAppearance] = useState<'inherit' | 'light' | 'dark' | 'system'>('inherit');
  const [density, setDensity] = useState<'inherit' | 'comfortable' | 'compact'>('inherit');
  const [direction, setDirection] = useState<'inherit' | 'ltr' | 'rtl'>('inherit');
  const [navigationPreference, setNavigationPreference] = useState<WorkspaceOptions['navigation'] | null>(null);
  const navigationMode = embedded ? options.navigation : navigationPreference ?? options.navigation;
  const currentRef = useRef(current);
  currentRef.current = current;

  function restoreFocus() {
    const root = rootRef.current;
    const request = pendingFocus.current;
    if (!root || !request || root.querySelector<HTMLDialogElement>('[id="' + drawerId + '"]')?.open) return;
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
    const dialog = root.querySelector<HTMLDialogElement>('[id="' + drawerId + '"]');
    const syncSize = () => {
      const rem = Number.parseFloat(getComputedStyle(root.ownerDocument.documentElement).fontSize);
      const width = root.clientWidth / rem;
      setNarrowWorkspace(width < options.mobileBelow);
      // Application preference never forces a rail into unusably narrow space.
      const adaptive: Mode = width < options.mobileBelow ? 'mobile' : width < options.expandedFrom ? 'compact' : 'expanded';
      const next: Mode = navigationMode === 'none' ? 'none' :
        navigationMode === 'drawer' ? 'drawer' :
        navigationMode === 'bottom' ? 'mobile' :
        adaptive === 'mobile' ? 'mobile' :
        navigationMode === 'compact' ? 'compact' :
        navigationMode === 'rail' ? 'expanded' : adaptive;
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
  }, [navigationMode, options.mobileBelow, options.expandedFrom, embedded]);

  useLayoutEffect(() => {
    restoreFocus();
  }, [mode, current, open]);

  useEffect(() => {
    if (embedded) return;
    const read = () => {
      const id = readRoute() ?? 'home';
      if (id === currentRef.current) return;
      pendingFocus.current = { kind: 'heading' };
      setCommand('');
      setCurrent(id);
      setOpen(false);
    };
    const initial = readRoute();
    if (initial) setCurrent(initial);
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
    if (id !== current) setCommand('');
    setCurrent(id);
    setOpen(false);
  }

  function navigation(surface: 'rail' | 'bottom' | 'drawer') {
    const compact = surface === 'rail' && mode === 'compact';
    const mobile = surface === 'bottom';
    const modal = surface === 'drawer';
    const items = mobile ? destinations.filter(item => item.primary) : destinations;
    const list = (group: readonly typeof destinations[number][]) => (
        <SideNavList>
          {group.map(item => (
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
    );
    return (
      <SideNav aria-label={modal ? 'All workspace destinations' : 'Workspace destinations'}
        data-adaptive-nav={modal ? undefined : ''} collapsed={compact} layout={mobile ? 'bottom' : 'standard'}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocusLabel(null); }}>
        {mobile ? list(items) : <>
          <SideNavGroup>
            <SideNavGroupLabel data-vf-visually-hidden={compact ? '' : undefined}>Workspace</SideNavGroupLabel>
            {list(items.filter(item => item.primary))}
          </SideNavGroup>
          <SideNavGroup>
            <SideNavGroupLabel data-vf-visually-hidden={compact ? '' : undefined}>Management</SideNavGroupLabel>
            {list(items.filter(item => !item.primary))}
          </SideNavGroup>
        </>}
      </SideNav>
    );
  }

  const MainRegion = embedded ? 'div' : AppShellMain;
  const rail = mode === 'expanded' || mode === 'compact';
  const hasDrawer = mode === 'mobile' || mode === 'drawer';
  const opener = <Button ref={openerRef} type="button" variant="secondary" data-adaptive-more="" hidden={!hasDrawer}
    iconOnly={narrowWorkspace} aria-label="All destinations" title="All destinations"
    aria-controls={drawerId} aria-expanded={open} onClick={() => { setOpen(true); report?.('Drawer opened'); }}>
      {narrowWorkspace ? <SvgIcon viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}><path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" /></SvgIcon> : 'All destinations'}
    </Button>;

  return (
    <ThemeScope theme={appearance === 'inherit' ? undefined : appearance}
      dir={direction === 'inherit' ? undefined : direction}
      data-vf-density={density === 'inherit' ? undefined : density}
      style={{ inlineSize: '100%', minInlineSize: 0 }}>
    <AppShell ref={rootRef} data-adaptive-shell="" data-workspace-reference="" data-adaptive-mode={mode} data-adaptive-reflow={reflow} data-workspace-narrow={narrowWorkspace ? '' : undefined}
      data-workspace-flow={options.scroll === 'flow' ? '' : undefined} data-workspace-embedded={embedded ? '' : undefined}
      data-workspace-full={!embedded ? '' : undefined}
      data-workspace-rail-side={options.railSide}
      style={tokenStyle({ appShell: {
        navigationInlineSize: mode === 'compact' ? '4rem' : options.railWidth,
        gap: options.gap, gutter: options.gutter, blockPadding: options.gutter, maxInlineSize: options.contentWidth,
      } })}>
      {options.header ? <AppShellHeader data-adaptive-header="">
        <div data-adaptive-header-copy="">
          <span data-workspace-mark="" aria-hidden="true"><SvgIcon viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}><path d="M4 6l8 12 8-12M9 6l3 5 3-5" strokeLinecap="round" strokeLinejoin="round" /></SvgIcon></span>
          <Text as="strong" variant="title-sm">{options.headerLabel || "Workspace"}</Text>
          <Text as="span" data-adaptive-caption=""><span data-vf-visually-hidden="">Current: </span>{labelFor(current)}</Text>
          <Text as="span" data-adaptive-focus-label="" hidden={mode !== 'compact' || focusLabel === null}>
            {focusLabel === null ? '' : 'Navigation: ' + labelFor(focusLabel)}
          </Text>
        </div>
        {opener}
      </AppShellHeader> : null}
      <AppShellBody data-adaptive-body="">
        <AppShellNavigation data-adaptive-rail="" hidden={!rail}>
          {rail ? <>
            <div data-workspace-rail-identity="" hidden={mode === 'compact'}>
              <Text as="strong" variant="label-md">Project review</Text>
              <Text as="span" variant="caption" tone="secondary">Local workspace</Text>
            </div>
            {navigation('rail')}
          </> : null}
        </AppShellNavigation>
        <MainRegion {...(embedded ? { 'data-vf-app-shell-main': '', role: 'region', 'aria-label': 'Workspace content' } : {})}>
          {!options.header ? opener : null}
          {!options.header && mode === 'compact' && focusLabel ? <Text as="p">Navigation: {labelFor(focusLabel)}</Text> : null}
          {destinations.map(item => (
            <section key={item.id} data-adaptive-panel={item.id} hidden={current !== item.id}>
              {item.id !== 'home' ? <nav aria-label="Breadcrumb">
                <ol data-workspace-breadcrumb="">
                  <li><Link href={hrefFor('home')} onClick={event => navigate(event, 'home')}>Overview</Link></li>
                  <li><span aria-hidden="true">/ </span><span aria-current="page">{item.label}</span></li>
                </ol>
              </nav> : null}
              <header data-workspace-page-heading="">
                <div data-workspace-heading-copy="">
                  <Text as="h2" variant="heading-md" id={hrefFor(item.id).slice(1)} tabIndex={-1}>{item.label}</Text>
                  <Text as="p" variant="body-sm" tone="secondary">{item.description}</Text>
                </div>
                {item.id === 'home' ? <a data-vf-button="" data-vf-variant="primary" href={hrefFor('projects')} onClick={event => navigate(event, 'projects')}>Review projects <SvgIcon viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}><path data-workspace-direction-arrow="" d="M5 12h14m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" /></SvgIcon></a> : null}
                {item.id === 'projects' ? <div data-workspace-commands="">
                <MenubarRoot aria-label="Project commands">
                  <MenubarMenu>
                    <MenubarTrigger>File</MenubarTrigger>
                    <MenubarContent aria-label="File">
                      <MenuRoot>
                        <MenuTrigger>Export preview</MenuTrigger>
                        <MenuContent aria-label="Export formats">
                          <MenubarItem onSelect={() => setCommand('CSV export requested (simulation).')}>CSV</MenubarItem>
                          <MenubarItem onSelect={() => setCommand('PDF export requested (simulation).')}>PDF</MenubarItem>
                        </MenuContent>
                      </MenuRoot>
                      <MenubarItem disabled>Archive workspace</MenubarItem>
                    </MenubarContent>
                  </MenubarMenu>
                  <MenubarMenu>
                    <MenubarTrigger>View</MenubarTrigger>
                    <MenubarContent aria-label="View">
                      <MenubarItem onSelect={() => setCommand('Projects contain simulated local data.')}>About projects</MenubarItem>
                    </MenubarContent>
                  </MenubarMenu>
                </MenubarRoot>
                </div> : null}
              </header>
              {item.id === 'projects' ? <>
                <Text as="p" role="status" variant="body-sm" data-workspace-command-status="">{command}</Text>
                <TabsRoot id={prefix + '-project-tabs'} defaultValue="records">
                  <TabsList aria-label="Project views">
                    <TabsTab value="records">Records</TabsTab>
                    <TabsTab value="activity">Activity</TabsTab>
                  </TabsList>
                  <TabsPanel value="records"><RecordManagement embedded compactFilters={narrowWorkspace} reviewState={{ reviewed: reviewedRecords, setReviewed: setReviewedRecords }} /></TabsPanel>
                  <TabsPanel value="activity">
                    <ul data-adaptive-activity="">{activity.map(task => <li key={task}>{task}</li>)}</ul>
                  </TabsPanel>
                </TabsRoot>
              </> : null}
              {item.id === 'reports' ? <div data-workspace-settings="">
                <label>Report scenario
                  <NativeSelect value={reportState} onChange={event => setReportState(event.currentTarget.value as typeof reportState)}>
                    <option value="ready">Populated</option><option value="loading">Loading</option>
                    <option value="error">Error</option><option value="empty">Empty</option>
                  </NativeSelect>
                </label>
                <Text as="p" variant="body-sm" tone="secondary">Choose a simulated data state. No network request is made.</Text>
                {reportState === 'loading' ? <div role="status"><Loading><LoadingIndicator variant="spinner" /></Loading> Loading reports…</div>
                  : reportState === 'error' ? <Alert severity="error" announcement="polite" heading="Reports could not be loaded"
                    actions={<Button type="button" variant="secondary" onClick={() => setReportState('ready')}>Retry</Button>}>
                    Simulated request failure. Your project data is unchanged.
                  </Alert>
                  : reportState === 'empty' ? <Text as="p" role="status">No reports are available.</Text>
                  : <ul data-adaptive-activity=""><li>Project activity summary</li><li>Record review summary</li></ul>}
              </div> : null}
              {item.id === 'inbox' ? <ul data-adaptive-activity=""><li>Project assignments are ready for review.</li><li>Check the next milestone in Projects.</li></ul> : null}
              {item.id === 'settings' ? <div data-workspace-settings="">
                <label>Appearance
                  <NativeSelect value={appearance} onChange={event => setAppearance(event.currentTarget.value as typeof appearance)}>
                    <option value="inherit">Inherit appearance</option>
                    <option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option>
                  </NativeSelect>
                </label>
                <label>Density
                  <NativeSelect value={density} onChange={event => setDensity(event.currentTarget.value as typeof density)}>
                    <option value="inherit">Inherit density</option>
                    <option value="comfortable">Comfortable</option><option value="compact">Compact</option>
                  </NativeSelect>
                </label>
                <label>Direction
                  <NativeSelect value={direction} onChange={event => setDirection(event.currentTarget.value as typeof direction)}>
                    <option value="inherit">Inherit direction</option>
                    <option value="ltr">Left to right</option><option value="rtl">Right to left</option>
                  </NativeSelect>
                </label>
                {!embedded ? <label>Navigation preference
                  <NativeSelect value={navigationMode} onChange={event => setNavigationPreference(event.currentTarget.value as WorkspaceOptions['navigation'])}>
                    <option value="adaptive">Adaptive</option><option value="rail">Expanded rail</option>
                    <option value="compact">Compact rail</option><option value="bottom">Bottom navigation</option>
                    <option value="drawer">Drawer</option>
                  </NativeSelect>
                </label> : <Text variant="body-sm" tone="secondary">Use Studio configuration to choose the navigation and preview width.</Text>}
                <Button type="button" variant="secondary" onClick={() => {
                  setAppearance('inherit'); setDensity('inherit'); setDirection('inherit'); setNavigationPreference(null);
                }}>Reset workspace preferences</Button>
              </div> : null}
              {item.id === 'home' ? <Flow gap="lg">
                <section data-workspace-review-summary="" aria-labelledby={prefix + '-review-title'}>
                  <Flow gap="md">
                    <Flow direction="inline" align="baseline" justify="space-between" wrap="wrap">
                      <Text as="h3" variant="title-lg" id={prefix + '-review-title'}>Review progress</Text>
                      <Text as="span" variant="body-sm" tone="secondary">Local review cycle</Text>
                    </Flow>
                    <Flow direction="inline" align="baseline" wrap="wrap" gap="xs">
                      <Text as="strong" variant="display-sm" data-workspace-progress-value="">{reviewedRecords.size}</Text>
                      <Text as="span" variant="body-md" tone="secondary">of {RECORDS.length} projects reviewed</Text>
                    </Flow>
                    <Progress aria-label="Projects reviewed" value={reviewedRecords.size} max={RECORDS.length} />
                    <Text as="p" variant="body-sm" tone="secondary">{RECORDS.length - reviewedRecords.size} projects remaining. Review records to update this progress.</Text>
                  </Flow>
                  <AutoGrid gap="sm" minItemSize="8rem" data-workspace-metrics="">
                    {(['Active', 'Pending', 'Paused'] as const).map(status => (
                      <div key={status} data-workspace-metric="">
                        <StatusIndicator severity={status === 'Active' ? 'success' : status === 'Pending' ? 'warning' : undefined}>{status}</StatusIndicator>
                        <Text as="strong" variant="heading-md">{RECORDS.filter(row => row.status === status).length}</Text>
                      </div>
                    ))}
                  </AutoGrid>
                </section>
                <div data-workspace-overview-grid="">
                  <section data-workspace-content-section="" aria-labelledby={prefix + '-queue-title'}>
                    <Flow direction="inline" align="baseline" justify="space-between" wrap="wrap">
                      <Text as="h3" variant="title-lg" id={prefix + '-queue-title'}>Next to review</Text>
                      <Link href={hrefFor('projects')} onClick={event => navigate(event, 'projects')}>View all projects</Link>
                    </Flow>
                    {RECORDS.every(row => reviewedRecords.has(row.id)) ? <Text as="p" tone="secondary">All projects have been reviewed.</Text> :
                      <ul data-workspace-queue="">
                        {RECORDS.filter(row => !reviewedRecords.has(row.id)).slice(0, 4).map(row => (
                          <li key={row.id}>
                            <span data-workspace-record-mark="" aria-hidden="true">{row.name.slice(0, 1)}</span>
                            <Flow gap="none"><Text as="strong" variant="label-md">{row.name}</Text><Text as="span" variant="caption" tone="secondary">{row.description}</Text></Flow>
                            <StatusIndicator severity={row.status === 'Active' ? 'success' : row.status === 'Pending' ? 'warning' : undefined}>{row.status}</StatusIndicator>
                          </li>
                        ))}
                      </ul>}
                  </section>
                  <section data-workspace-content-section="" aria-labelledby={prefix + '-note-title'}>
                    <Text as="h3" variant="title-lg" id={prefix + '-note-title'}>Working notes</Text>
                    <Text as="p" variant="body-sm" tone="secondary">Keep a note while reviewing records or navigating to another view.</Text>
                    <div data-adaptive-draft="">
                      <label htmlFor={prefix + "-note"}>Draft note</label>
                      <Input id={prefix + "-note"} placeholder="Add a reminder…" value={draft} onChange={event => setDraft(event.currentTarget.value)} />
                    </div>
                    <Text as="p" variant="caption" tone="secondary">Drafts are kept only in this local example.</Text>
                  </section>
                </div>
                <section data-workspace-content-section="" aria-labelledby={prefix + '-activity-title'}>
                  <Text as="h3" variant="title-lg" id={prefix + '-activity-title'}>Workspace activity</Text>
                  <ul data-adaptive-activity="">{activity.map(task => <li key={task}>{task}</li>)}</ul>
                </section>
              </Flow> : null}
            </section>
          ))}
        </MainRegion>
      </AppShellBody>
      {options.footer || mode === 'mobile' ? <AppShellFooter data-adaptive-footer="">
        {options.footer ? <Text as="p" data-adaptive-status="">{options.footerLabel}</Text> : null}
        <div data-adaptive-bottom="">{mode === 'mobile' ? navigation('bottom') : null}</div>
      </AppShellFooter> : null}
      <DrawerRoot id={drawerId} placement={options.railSide} open={open} onOpenChange={setOpen} initialFocusRef={drawerInitialFocusRef}>
        <DrawerTitle>All workspace destinations</DrawerTitle>
        <DrawerBody>{navigation('drawer')}</DrawerBody>
        <DrawerClose>Close navigation</DrawerClose>
      </DrawerRoot>
    </AppShell>
    </ThemeScope>
  );
}

// Reusable application-owned composition shared with the standalone table example.
type Status = 'Active' | 'Paused' | 'Pending';
type RecordRow = { id: number; name: string; status: Status; description: string };
type SortKey = 'name' | 'status';
type SortDirection = 'ascending' | 'descending';

const PAGE_SIZE = 5;
const RECORDS: RecordRow[] = [
  { id: 1, name: 'Atlas', status: 'Active', description: 'Design system audit' },
  { id: 2, name: 'Beacon', status: 'Paused', description: 'Customer portal' },
  { id: 3, name: 'Cedar', status: 'Pending', description: 'Accessibility review' },
  { id: 4, name: 'Delta', status: 'Active', description: 'Platform integration' },
  { id: 5, name: 'Ember', status: 'Paused', description: 'Research workspace' },
  { id: 6, name: 'Fjord', status: 'Pending', description: 'Release preparation' },
  { id: 7, name: 'Grove', status: 'Active', description: 'Design operations' },
  { id: 8, name: 'Harbor', status: 'Paused', description: 'Service dashboard' },
  { id: 9, name: 'Indigo', status: 'Pending', description: 'Content migration' },
  { id: 10, name: 'Juniper', status: 'Active', description: 'Developer experience' },
  { id: 11, name: 'Keystone', status: 'Paused', description: 'Reporting refresh' },
  { id: 12, name: 'Lumen', status: 'Pending', description: 'Navigation research' },
];

type ReviewState = { reviewed: Set<number>; setReviewed: React.Dispatch<React.SetStateAction<Set<number>>> };

export function RecordManagement({ embedded = false, compactFilters = false, reviewState }: { embedded?: boolean; compactFilters?: boolean; reviewState?: ReviewState } = {}) {
  const filterId = useId();
  const [statusFilter, setStatusFilter] = useState<Status | ''>('');
  const [recordFilter, setRecordFilter] = useState('');
  const [details, setDetails] = useState<RecordRow | null>(null);
  const [viewPreference, setViewPreference] = useState<'auto' | 'list' | 'table'>('auto');
  const [recordView, setRecordView] = useState<'list' | 'table'>(compactFilters && embedded ? 'list' : 'table');
  const viewRegion = useRef<HTMLDivElement>(null);
  const viewControl = useRef<HTMLSelectElement>(null);
  useLayoutEffect(() => {
    const next = !embedded ? 'table' : viewPreference === 'auto' ? (compactFilters ? 'list' : 'table') : viewPreference;
    if (next === recordView || details) return;
    // Keep focus on a stable public control when the presentation changes.
    if (viewRegion.current?.contains(viewRegion.current.ownerDocument.activeElement)) viewControl.current?.focus({ preventScroll: true });
    setRecordView(next);
  }, [embedded, compactFilters, viewPreference, recordView, details]);
  const [query, setQuery] = React.useState('');
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [filterFocused, setFilterFocused] = useState(false);
  const filterTrigger = useRef<HTMLButtonElement>(null);
  const filterTriggerFocused = useRef(false);
  const filterPanel = useRef<HTMLDivElement>(null);
  const filterCount = Number(Boolean(query.trim())) + Number(Boolean(statusFilter)) + Number(Boolean(recordFilter));
  useLayoutEffect(() => {
    if (!compactFilters && filterTriggerFocused.current) {
      filterPanel.current?.querySelector<HTMLInputElement>('[data-vf-search-field-input]')?.focus();
      filterTriggerFocused.current = false;
    }
  }, [compactFilters]);
  const [localReviewed, setLocalReviewed] = React.useState<Set<number>>(() => new Set());
  const reviewed = reviewState?.reviewed ?? localReviewed;
  const setReviewed = reviewState?.setReviewed ?? setLocalReviewed;
  const [sortKey, setSortKey] = React.useState<SortKey>('name');
  const [sortDirection, setSortDirection] = React.useState<SortDirection>('ascending');
  const [page, setPage] = React.useState(1);
  const [selected, setSelected] = React.useState<Set<number>>(() => new Set());
  const [actionStatus, setActionStatus] = React.useState(embedded ? '' : 'No bulk action has run.');

  const filtered = React.useMemo(() => RECORDS.filter((record) =>
    record.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()) &&
    (!statusFilter || record.status === statusFilter) &&
    (!recordFilter || record.name === recordFilter)), [query, statusFilter, recordFilter]);
  const sorted = React.useMemo(() => [...filtered].sort((a, b) => {
    const comparison = a[sortKey].localeCompare(b[sortKey]);
    return sortDirection === 'ascending' ? comparison : -comparison;
  }), [filtered, sortDirection, sortKey]);
  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageRows = sorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const pageSelected = pageRows.filter((row) => selected.has(row.id));
  const allPageSelected = pageRows.length > 0 && pageSelected.length === pageRows.length;
  const somePageSelected = pageSelected.length > 0 && !allPageSelected;

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDirection((current) => current === 'ascending' ? 'descending' : 'ascending');
    else {
      setSortKey(key);
      setSortDirection('ascending');
    }
    setPage(1);
  }

  function toggleRow(id: number, checked: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      if (checked) next.add(id); else next.delete(id);
      return next;
    });
  }

  function togglePage(checked: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      for (const row of pageRows) checked ? next.add(row.id) : next.delete(row.id);
      return next;
    });
  }

  function runBulkAction() {
    if (pageSelected.length) setReviewed(current => new Set([...current, ...pageSelected.map(row => row.id)]));
    setActionStatus(pageSelected.length === 0
      ? 'No rows were changed because this page has no selection.'
      : embedded
        ? `${pageSelected.length} project${pageSelected.length === 1 ? '' : 's'} marked reviewed.`
        : `${pageSelected.length} selected row${pageSelected.length === 1 ? '' : 's'} on this page marked reviewed by the fake application action.`);
  }

  const pageSelectionMessage = embedded
    ? (pageSelected.length > 0 || selected.size > 0
      ? `${pageSelected.length} selected on this page${selected.size > pageSelected.length ? ' · ' + selected.size + ' across pages' : ''}.`
      : `${filtered.length} project${filtered.length === 1 ? '' : 's'}`)
    : `${pageSelected.length} selected on this page. Off-page results are not selected by the page selection control.`;

  const recordActions = (row: RecordRow) => (
    <>
      {embedded ? <Button type="button" variant="ghost" size="sm" aria-label={'Details for ' + row.name} onClick={() => setDetails(row)}>Details</Button> : null}
                          <MenuRoot>
                            <MenuTrigger data-vf-button="" data-vf-variant={embedded ? "ghost" : "secondary"} data-vf-size={embedded ? "sm" : undefined} aria-label={embedded ? 'More actions for ' + row.name : row.name + ' actions'}>{embedded ? 'More' : 'Actions'}</MenuTrigger>
                            <MenuContent aria-label={row.name + ' actions'}>
                              <MenuItem onSelect={() => toggleRow(row.id, true)}>Select record</MenuItem>
                              <MenuItem onSelect={() => setReviewed(current => new Set([...current, row.id]))}>Mark reviewed</MenuItem>
                              <MenuItem disabled>Archive</MenuItem>
                            </MenuContent>
                          </MenuRoot>
    </>
  );
  const toolbar = (
    <div className="table-toolbar">
            <div data-workspace-search="">
              <label htmlFor={filterId}>Filter by name</label>
              <SearchFieldRoot value={query} onValueChange={value => { setQuery(value); setPage(1); }}>
                <SearchFieldInput id={filterId} placeholder="Search projects" />
                <SearchFieldClear aria-label="Clear filter" />
              </SearchFieldRoot>
            </div>
            {embedded ? <>
              <Select label="Status" fullWidth value={statusFilter} onValueChange={value => { setStatusFilter(value as Status | ''); setPage(1); }}
                options={(['Active', 'Paused', 'Pending'] as const).map(value => ({ value, label: value }))}
                placeholder="All statuses" clearable clearLabel="Clear status filter" />
              <Autocomplete label="Find a record" fullWidth placeholder="Choose a project" options={RECORDS.map(row => row.name)} value={recordFilter}
                onValueChange={value => { setRecordFilter(value); setPage(1); }} emptyText="No matching records" />
              <Button type="button" variant="secondary" onClick={() => {
                setQuery(''); setStatusFilter(''); setRecordFilter(''); setPage(1);
              }}>Reset filters</Button>
            </> : null}
          </div>
  );

  return (
    <div className="table-example-main" data-workspace-records="" data-workspace-integrated={embedded ? '' : undefined}>
          {!embedded ? <header>
            <Text as="h1" variant="heading-md">Native table management</Text>
            <Text as="p">Filter, sort, select and review records using a semantic table. Open Actions, or focus a record name and press Shift+F10.</Text>
          </header> : null}

          {embedded ? <DisclosureRoot data-workspace-filter-disclosure="" data-workspace-filter-compact={compactFilters ? '' : undefined}
            open={!compactFilters || filtersExpanded || filterFocused} onOpenChange={setFiltersExpanded}>
            <DisclosureTrigger ref={filterTrigger} hidden={!compactFilters}
              onFocus={() => { filterTriggerFocused.current = true; }}
              onBlur={() => { if (compactFilters) filterTriggerFocused.current = false; }}>
              <span>Filters{filterCount > 0 ? ' · ' + filterCount + ' active' : ''}</span>
              <SvgIcon viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}><path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" /></SvgIcon>
            </DisclosureTrigger>
            <DisclosurePanel ref={filterPanel}
              onFocusCapture={() => setFilterFocused(true)}
              onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFilterFocused(false); }}>
              {toolbar}
            </DisclosurePanel>
          </DisclosureRoot> : toolbar}


          <div data-workspace-selection="">
            <Text as="p" role="status" aria-live="polite" variant="body-sm">{pageSelectionMessage}</Text>
            {embedded && pageSelected.length > 0 ? <Button type="button" aria-label="Mark reviewed — selected records on this page" onClick={runBulkAction}>Mark reviewed</Button> : null}
          </div>

          {embedded ? <div data-workspace-record-tools="">
            <label data-workspace-view-control=""><Text as="span" variant="body-sm">View</Text>
              <NativeSelect ref={viewControl} value={viewPreference} fieldSize="sm" onChange={event => setViewPreference(event.currentTarget.value as typeof viewPreference)}>
                <option value="auto">Automatic ({compactFilters ? 'list' : 'table'})</option>
                <option value="list">List</option>
                <option value="table">Table</option>
              </NativeSelect>
            </label>
            {recordView === 'list' ? <label data-workspace-view-control=""><Text as="span" variant="body-sm">Sort by</Text>
              <NativeSelect value={sortKey + ':' + sortDirection} fieldSize="sm" onChange={event => {
                const [key, direction] = event.currentTarget.value.split(':') as [SortKey, SortDirection];
                setSortKey(key); setSortDirection(direction); setPage(1);
              }}>
                <option value="name:ascending">Name A–Z</option><option value="name:descending">Name Z–A</option>
                <option value="status:ascending">Status A–Z</option><option value="status:descending">Status Z–A</option>
              </NativeSelect>
            </label> : null}
          </div> : null}
          <div ref={viewRegion} data-workspace-record-presentation={recordView}>
          {embedded && recordView === 'list' ? <section aria-label="Project records">
            <div data-workspace-list-selection="">
              <Checkbox aria-label="Select all rows on this page" disabled={pageRows.length === 0} checked={allPageSelected} indeterminate={somePageSelected} onChange={event => togglePage(event.currentTarget.checked)} />
              <Text as="span" variant="body-sm" tone="secondary">Select this page</Text>
            </div>
            {pageRows.length ? <ul role="list" data-workspace-record-list="" aria-label="Project list">
              {pageRows.map(row => <li key={row.id} data-workspace-record-card="" data-workspace-record-selected={selected.has(row.id) ? '' : undefined}>
                <div data-workspace-record-card-heading="">
                  <Checkbox aria-label={'Select ' + row.name} checked={selected.has(row.id)} onChange={event => toggleRow(row.id, event.currentTarget.checked)} />
                  <div data-workspace-record-copy=""><Text as="strong" variant="title-sm">{row.name}</Text><Text as="span" variant="body-sm" tone="secondary">{row.description}</Text></div>
                </div>
                <dl data-workspace-record-card-fields="">
                  <div><dt>Status</dt><dd><StatusIndicator severity={row.status === 'Active' ? 'success' : row.status === 'Pending' ? 'warning' : undefined}>{row.status}</StatusIndicator></dd></div>
                  <div><dt>Review</dt><dd>{reviewed.has(row.id) ? 'Reviewed' : 'To review'}</dd></div>
                </dl>
                <div data-workspace-record-card-actions="">{recordActions(row)}</div>
              </li>)}
            </ul> : <Text as="p" data-workspace-empty="">No records match the current filter.</Text>}
          </section> : <>
          {embedded ? <Text as="p" variant="body-sm" tone="secondary" data-workspace-scroll-hint="">Scroll horizontally to see all table columns.</Text> : null}
          <div className="table-scroll" role="region" aria-label="Record table" tabIndex={0}>
            <table>
              <caption data-vf-visually-hidden={embedded ? '' : undefined}>Records available for review</caption>
              <thead>
                <tr>
                  <th scope="col" className="selection-cell">
                    <Checkbox
                      disabled={pageRows.length === 0}
                      aria-label="Select all rows on this page"
                      checked={allPageSelected}
                      indeterminate={somePageSelected}
                      onChange={(event) => togglePage(event.currentTarget.checked)}
                    />
                  </th>
                  <th scope="col" aria-sort={sortKey === 'name' ? sortDirection : undefined}>
                    <Button type="button" variant={embedded ? "ghost" : "secondary"} size={embedded ? "sm" : undefined}
                      aria-label={embedded ? 'Name' + (sortKey === 'name' ? ', ' + sortDirection : '') : undefined} onClick={() => toggleSort('name')}>
                      Name{sortKey === 'name' ? embedded ? <span aria-hidden="true">{sortDirection === 'ascending' ? '↑' : '↓'}</span> : `, ${sortDirection}` : null}
                    </Button>
                  </th>
                  <th scope="col" aria-sort={sortKey === 'status' ? sortDirection : undefined}>
                    <Button type="button" variant={embedded ? "ghost" : "secondary"} size={embedded ? "sm" : undefined}
                      aria-label={embedded ? 'Status' + (sortKey === 'status' ? ', ' + sortDirection : '') : undefined} onClick={() => toggleSort('status')}>
                      Status{sortKey === 'status' ? embedded ? <span aria-hidden="true">{sortDirection === 'ascending' ? '↑' : '↓'}</span> : `, ${sortDirection}` : null}
                    </Button>
                  </th>
                  {embedded ? <th scope="col">Review</th> : null}
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((row) => (
                  <tr key={row.id}>
                    <td className="selection-cell"><Checkbox aria-label={`Select ${row.name}`} checked={selected.has(row.id)} onChange={(event) => toggleRow(row.id, event.currentTarget.checked)} /></td>
                    <th scope="row">
                      <ContextMenuRoot>
                        <ContextMenuTrigger role="group" aria-label={row.name + ' context commands'} title="Right-click or press Shift+F10 for record commands">
                          {embedded ? <div data-workspace-record-identity="">
                            <span data-workspace-record-mark="" aria-hidden="true">{row.name.slice(0, 1)}</span>
                            <span data-workspace-record-copy=""><Text as="strong" variant="label-md">{row.name}</Text><Text as="span" variant="caption" tone="secondary">{row.description}</Text></span>
                          </div> : row.name}
                        </ContextMenuTrigger>
                        <ContextMenuContent aria-label={row.name + ' context menu'}>
                          <ContextMenuItem onSelect={() => toggleRow(row.id, true)}>Select record</ContextMenuItem>
                          <ContextMenuItem onSelect={() => setReviewed(current => new Set([...current, row.id]))}>Mark reviewed</ContextMenuItem>
                          <ContextMenuItem disabled>Archive</ContextMenuItem>
                        </ContextMenuContent>
                      </ContextMenuRoot>
                    </th>
                    <td>{embedded ? <StatusIndicator severity={row.status === 'Active' ? 'success' : row.status === 'Pending' ? 'warning' : undefined}>{row.status}</StatusIndicator> : row.status}{!embedded && reviewed.has(row.id) ? ' · Reviewed' : ''}</td>
                    {embedded ? <td><Text as="span" variant="body-sm" tone={reviewed.has(row.id) ? undefined : 'secondary'}>{reviewed.has(row.id) ? 'Reviewed' : 'To review'}</Text></td> : null}
                    <td>
                      {recordActions(row)}
                    </td>
                  </tr>
                ))}
                {pageRows.length === 0 ? <tr><td colSpan={embedded ? 5 : 4} data-workspace-empty="">No records match the current filter.</td></tr> : null}
              </tbody>
            </table>
          </div>
          </>}
          </div>

          <div className="table-actions">
            {!embedded ? <Button type="button" disabled={pageSelected.length === 0} onClick={runBulkAction}>Mark selected on this page reviewed</Button> : null}
            <Text as="span" role="status" aria-live="polite" variant="body-sm">{actionStatus}</Text>
          </div>

          <div data-workspace-table-footer="">
          {embedded ? <Text as="span" variant="body-sm" tone="secondary">{sorted.length ? (safePage - 1) * PAGE_SIZE + 1 : 0}–{Math.min(safePage * PAGE_SIZE, sorted.length)} of {sorted.length} projects</Text> : null}
          <PaginationRoot aria-label="Record pages">
            <PaginationPrevious href={safePage > 1 ? '#previous' : undefined} aria-label="Previous page" aria-disabled={safePage === 1 || undefined} onClick={(event) => { event.preventDefault(); if (safePage > 1) setPage(safePage - 1); }}>Previous</PaginationPrevious>
            <Text as="span" aria-live="polite">Page {safePage} of {pageCount}</Text>
            <PaginationNext href={safePage < pageCount ? '#next' : undefined} aria-label="Next page" aria-disabled={safePage === pageCount || undefined} onClick={(event) => { event.preventDefault(); if (safePage < pageCount) setPage(safePage + 1); }}>Next</PaginationNext>
          </PaginationRoot>
          </div>

          {embedded ? <DialogRoot open={details !== null} onOpenChange={open => { if (!open) setDetails(null); }}>
            <DialogHeader><DialogTitle>Project details</DialogTitle></DialogHeader>
            <DialogBody>
              {details ? <Flow gap="md">
                <Flow direction="inline" align="center" gap="sm"><span data-workspace-record-mark="" aria-hidden="true">{details.name.slice(0, 1)}</span><Flow gap="xs"><Text as="strong" variant="title-lg">{details.name}</Text><Text as="p" variant="body-sm" tone="secondary">{details.description}</Text></Flow></Flow>
                <dl data-workspace-detail-fields=""><div><dt>Status</dt><dd>{details.status}</dd></div><div><dt>Review</dt><dd>{reviewed.has(details.id) ? 'Reviewed' : 'To review'}</dd></div></dl>
                <Button type="button" disabled={reviewed.has(details.id)} onClick={() => setReviewed(current => new Set([...current, details.id]))}>{reviewed.has(details.id) ? 'Reviewed' : 'Mark reviewed'}</Button>
              </Flow> : null}
            </DialogBody>
            <DialogFooter><DialogClose data-vf-button="" data-vf-variant="secondary">Close details</DialogClose></DialogFooter>
          </DialogRoot> : null}
          <aside className="grid-decision-note" hidden={embedded}>
            <Text as="h2" variant="heading-md">Why this is not a data grid</Text>
            <Text as="p">The task uses ordinary controls inside a semantic table. It does not require spreadsheet-style two-dimensional focus, cell editing, range selection, or author-managed arrow-key navigation.</Text>
          </aside>
    </div>
  );
}

