import { atomIcon } from '@vyrnforge/icons/atom';
import { chevronDownIcon } from '@vyrnforge/icons/chevron-down';
import { chevronRightIcon } from '@vyrnforge/icons/chevron-right';
import { List, ListItem } from '@vyrnforge/react/list';
import { Icon } from '@vyrnforge/react/icon';
import { searchIcon } from '@vyrnforge/icons/search';
import { settingsIcon } from '@vyrnforge/icons/settings';
import { sunIcon } from '@vyrnforge/icons/sun';
import { moonIcon } from '@vyrnforge/icons/moon';
import { maximizeIcon } from '@vyrnforge/icons/maximize';
import { minimizeIcon } from '@vyrnforge/icons/minimize';
import { type ReactNode, memo, useEffect, useMemo, useState } from 'react';
import { AppShellHeader } from '@vyrnforge/react/app-shell';
import { Button } from '@vyrnforge/react/button';
import { Text } from '@vyrnforge/react/text';
import { Flow } from '@vyrnforge/react/layout';
import { Link } from '@vyrnforge/react/link';
import { SearchFieldRoot, SearchFieldInput, SearchFieldClear } from '@vyrnforge/react/search-field';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { topicSearchEntry } from './topic-search.ts';
import type { DocsLinks } from './page-model.ts';
import { useTheme, type useShellNavigation, type DocsTheme } from './useShellPreferences.ts';

function HeaderTools({ links, theme, change, focus }: { focus?: ReactNode; links: DocsLinks; theme: DocsTheme; change: (value: DocsTheme) => void }) {
  const playground = Boolean(focus);
  const [search, setSearch] = useState('');
  useEffect(() => setSearch(''), [links]);
  const pages = useMemo(() => [{ title: 'React overview', href: links.home, keywords: 'getting started setup' },
    { title: 'Browse components', href: links.catalogIndex.components, keywords: 'catalog component guides examples' },
    { title: 'Browse patterns', href: links.catalogIndex.patterns, keywords: 'catalog composition workflows patterns' },
    { title: 'Component API reference', href: links.catalogIndex.componentApi, keywords: 'api catalog props types' },
    { title: 'Pattern API reference', href: links.catalogIndex.patternApi, keywords: 'api catalog composition' },
    { title: 'Library Insights', href: links.insights, keywords: 'library statistics components packages exports bundle size history analytics' },
    { title: 'Design tokens', href: links.tokens,
      keywords: 'foundations tokens spacing typography colors semantic roles css variables radius motion shadows' },
    { title: 'Theming', href: links.themes,
      keywords: 'customization foundations branded themes scope nested local override css token semantic color' },
    { title: 'Theme Studio', href: links.builder,
      keywords: 'customization create theme builder semantic color roles token inspector override editor export css typescript light dark brand' },
    { title: 'Dark mode', href: links.darkMode,
      keywords: 'customization dark light system color scheme prefers-color-scheme ssr theme scope' },
    { title: 'Right-to-left', href: links.rtl,
      keywords: 'customization rtl right-to-left direction arabic hebrew lang dir bidi localization internationalization' },
    { title: 'Styling & CSS', href: links.styling,
      keywords: 'foundations styles stylesheet css customization cascade layers browser bundler ssr hydration override reset' },
    { title: 'Overlay utility', href: links.overlay,
      keywords: 'utilities overlay playground popover tooltip preview card dialog drawer theme placement elevation stacking backdrop RTL customization' },
    { title: 'Motion utility', href: links.motion,
      keywords: 'utilities motion transitions animation duration easing keyframes reduced-motion reduced motion accessibility loading spinner shimmer css tokens' },
    ...links.catalog.groups.flatMap(group => group.items.map(topicSearchEntry)),
    ...links.catalog.api.map(topicSearchEntry),
    { title: 'Floating Action Button', href: links.guide + '#react-button-floating-action-button', keywords: 'FAB floating action extended icon button' },
    { title: 'Floating placement', href: links.layout, keywords: 'Float fixed absolute logical safe area FAB' },
    { title: 'VyrnForge Icons', href: links.icon.library, keywords: 'icon library explorer gallery catalog search category filter copy icon names outlined filled rounded sharp' },
  ], [links]);
  const matches = useMemo(() => search.trim() ? pages.filter(item =>
    (item.title + ' ' + item.keywords).toLowerCase().includes(search.toLowerCase().trim())) : [], [search, pages]);
  useEffect(() => {
    if (!playground) return;
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        document.getElementById('vf-react-search')?.focus();
      }
    };
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, [playground]);
  const settings = <>
    <div className="vf-docs-version-control"><label htmlFor="vf-react-version">Version</label>
      <NativeSelect id="vf-react-version" defaultValue={links.channel}><option value={links.channel}>{links.channel}</option></NativeSelect>
    </div>
    <div className="vf-docs-theme-control"><label htmlFor="vf-react-theme">Theme</label>
      <NativeSelect id="vf-react-theme" value={theme} onChange={event => change(event.currentTarget.value as DocsTheme)}>
        <option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option>
      </NativeSelect>
    </div>
  </>;
  const framework = <div className="vf-docs-framework-control">
      <label htmlFor="vf-react-framework">Framework</label>
      <NativeSelect id="vf-react-framework"
        {...(playground && { variant: 'plain', leading: <Icon icon={atomIcon} className="vf-studio-react-mark" size="lg" />, indicator: <Icon icon={chevronDownIcon} /> })}
        value={links.self} onChange={event => {
        if (event.currentTarget.value !== links.self) window.location.assign(event.currentTarget.value);
      }}><option value={links.native}>Native Web</option><option value={links.self}>{playground ? 'React' : 'React (pilot)'}</option></NativeSelect>
    </div>;
  return <div className="vf-docs-header-tools">
    {playground && framework}
    <SearchFieldRoot className="vf-docs-search" onKeyDown={event => {
        if (!search) return;
        const input = event.currentTarget.querySelector('input');
        if (event.key === 'Escape') {
          setSearch('');
          input?.focus();
          return;
        }
        if (!playground || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
        const results = Array.from(event.currentTarget.querySelectorAll<HTMLAnchorElement>('#vf-react-results a'));
        if (!results.length) return;
        event.preventDefault();
        const current = results.indexOf(event.target as HTMLAnchorElement);
        const next = event.key === 'ArrowDown' ? current + 1 : (current < 0 ? results.length - 1 : current - 1);
        (results[next] ?? input)?.focus();
      }} onBlur={event => {
        if (playground && !event.currentTarget.contains(event.relatedTarget)) setSearch('');
      }} aria-label="React documentation search" value={search} onValueChange={setSearch}>
      {playground && <Icon icon={searchIcon} />}
      <label htmlFor="vf-react-search" data-vf-visually-hidden="">Search React documentation</label>
      <SearchFieldInput id="vf-react-search" data-vf-input="" placeholder={playground ? 'Search components...' : 'Search docs'} aria-controls="vf-react-results" />
      {playground && !search && <Text variant="caption" tone="secondary" aria-hidden="true">Ctrl K</Text>}
      {(!playground || search) && <SearchFieldClear aria-label="Clear search">×</SearchFieldClear>}
      <span data-vf-visually-hidden="" role="status" aria-live="polite">{search ? matches.length + ' React documentation results' : ''}</span>
      <div id="vf-react-results" className="vf-docs-search-panel" data-vf-docs-react-results="" hidden={!search}>
        <Text as="p" className="vf-docs-search-label">React documentation results</Text>
        {matches.length && playground ? <List size="sm" gutter="none" aria-label="Search results">
          {matches.map(item => <ListItem key={item.href + ':' + item.title}>
            <Link href={item.href}>{item.title}<Icon icon={chevronRightIcon} /></Link>
          </ListItem>)}
        </List> : matches.length ? <Flow as="ul" gap="xs">{matches.map(item => <li key={item.href + ':' + item.title}>
          <Link href={item.href}>{item.title}</Link></li>)}</Flow> : <Text as="p">No matching React documentation.</Text>}
      </div>
    </SearchFieldRoot>
    {playground ? <Flow direction="inline" gap="xs" align="center" className="vf-studio-actions">
      {focus}
      <Button type="button" size="sm" variant="ghost" iconOnly aria-label="Toggle color theme"
        onClick={() => change(document.documentElement.dataset.vfTheme === 'dark' ? 'light' : 'dark')}>
        <Icon icon={theme === 'dark' ? moonIcon : sunIcon} />
      </Button>
      <details className="vf-docs-workspace-header-tools" onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }} onKeyDown={event => {
        if (event.key === 'Escape') {
          event.currentTarget.open = false;
          event.currentTarget.querySelector('summary')?.focus();
        }
      }}>
        <summary aria-label="Settings"><Icon icon={settingsIcon} /></summary>
        <Flow className="vf-studio-settings" gap="md">{settings}</Flow>
      </details>
    </Flow> : <>{framework}{settings}</>}
  </div>;
}

export const DocumentationHeader = memo(function DocumentationHeader({ links, compact, nav, playground }: { playground: boolean; links: DocsLinks; compact: boolean; nav: ReturnType<typeof useShellNavigation> }) {
  const { theme, change } = useTheme();
  const toggle = <Button ref={nav.menuRef} leading={playground && !nav.mobile ? <Icon icon={nav.visible ? maximizeIcon : minimizeIcon} /> : undefined} type="button" variant="ghost" size="sm" className="vf-docs-menu-toggle"
        hidden={!nav.ready || (!nav.mobile && !compact)} aria-controls="vf-docs-navigation" aria-expanded={nav.visible}
        onClick={() => { if (nav.visible) nav.menuRef.current?.focus(); nav.setExpanded(!nav.expanded); }}>
        {nav.mobile ? 'Menu' : nav.visible ? 'Focus mode' : 'Show navigation'}
      </Button>;
  const collapseTools = compact || nav.mobile;
  return <AppShellHeader className="vf-docs-header" data-vf-docs-react-header=""><div className="vf-docs-header-inner">
    <div className="vf-docs-brand-row">
      {!playground && toggle}
      <Link className="vf-docs-brand" href={links.home}>
        {<svg className="vf-docs-brand-mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
          <path fill="currentColor" d="M0 4h8l8 15 8-15h8L16 31Z" /><path fill="var(--vf-docs-brand-highlight, currentColor)" d="M12 4h8l-4 8Z" />
        </svg>}
        <span className="vf-docs-brand-full">VyrnForge <Text as="span">{compact ? 'UI' : 'Docs'}</Text></span>
        <span className="vf-docs-brand-compact">VF Docs <span data-vf-visually-hidden="">VyrnForge</span></span>
      </Link>
      {!playground && <span className="vf-docs-surface">{compact ? 'React · TSX' : 'React · ' + links.channel}</span>}
    </div>
    {playground ? <HeaderTools links={links} theme={theme} change={change} focus={toggle} /> : collapseTools ? <details className="vf-docs-workspace-header-tools"><summary>Search &amp; settings</summary><HeaderTools links={links} theme={theme} change={change} /></details> : <HeaderTools links={links} theme={theme} change={change} />}
  </div></AppShellHeader>;
});
