import { memo, useEffect, useMemo, useState } from 'react';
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

function HeaderTools({ links, theme, change }: { links: DocsLinks; theme: DocsTheme; change: (value: DocsTheme) => void }) {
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
  return <div className="vf-docs-header-tools">
    <SearchFieldRoot className="vf-docs-search" aria-label="React documentation search" value={search} onValueChange={setSearch}>
      <label htmlFor="vf-react-search" data-vf-visually-hidden="">Search React documentation</label>
      <SearchFieldInput id="vf-react-search" data-vf-input="" placeholder="Search docs" aria-controls="vf-react-results"
        onKeyDown={event => { if (event.key === 'Escape' && search) setSearch(''); }} />
      <SearchFieldClear aria-label="Clear search">×</SearchFieldClear>
      <span data-vf-visually-hidden="" role="status" aria-live="polite">{search ? matches.length + ' React documentation results' : ''}</span>
      <div id="vf-react-results" className="vf-docs-search-panel" data-vf-docs-react-results="" hidden={!search}>
        <Text as="p" className="vf-docs-search-label">React documentation results</Text>
        {matches.length ? <Flow as="ul" gap="xs">{matches.map(item => <li key={item.href + ':' + item.title}>
          <Link href={item.href}>{item.title}</Link></li>)}</Flow> : <Text as="p">No matching React documentation.</Text>}
      </div>
    </SearchFieldRoot>
    <div className="vf-docs-framework-control">
      <label htmlFor="vf-react-framework">Framework</label>
      <NativeSelect id="vf-react-framework" value={links.self} onChange={event => {
        if (event.currentTarget.value !== links.self) window.location.assign(event.currentTarget.value);
      }}><option value={links.native}>Native Web</option><option value={links.self}>React (pilot)</option></NativeSelect>
    </div>
    <div className="vf-docs-version-control"><label htmlFor="vf-react-version">Version</label>
      <NativeSelect id="vf-react-version" defaultValue={links.channel}><option value={links.channel}>{links.channel}</option></NativeSelect>
    </div>
    <div className="vf-docs-theme-control"><label htmlFor="vf-react-theme">Theme</label>
      <NativeSelect id="vf-react-theme" value={theme} onChange={event => change(event.currentTarget.value as DocsTheme)}>
        <option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option>
      </NativeSelect>
    </div>
  </div>;
}

export const DocumentationHeader = memo(function DocumentationHeader({ links, compact, nav }: { links: DocsLinks; compact: boolean; nav: ReturnType<typeof useShellNavigation> }) {
  const { theme, change } = useTheme();
  const collapseTools = compact || nav.mobile;
  return <AppShellHeader className="vf-docs-header" data-vf-docs-react-header=""><div className="vf-docs-header-inner">
    <div className="vf-docs-brand-row">
      <Button ref={nav.menuRef} type="button" variant="ghost" size="sm" className="vf-docs-menu-toggle"
        hidden={!nav.ready || (!nav.mobile && !compact)} aria-controls="vf-docs-navigation" aria-expanded={nav.visible}
        onClick={() => { if (nav.visible) nav.menuRef.current?.focus(); nav.setExpanded(!nav.expanded); }}>
        {nav.mobile ? 'Menu' : nav.visible ? 'Focus mode' : 'Show navigation'}
      </Button>
      <Link className="vf-docs-brand" href={links.home}>
        {<svg className="vf-docs-brand-mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
          <path fill="currentColor" d="M0 4h8l8 15 8-15h8L16 31Z" /><path fill="var(--vf-docs-brand-highlight, currentColor)" d="M12 4h8l-4 8Z" />
        </svg>}
        <span className="vf-docs-brand-full">VyrnForge <Text as="span">{compact ? 'UI' : 'Docs'}</Text></span>
        <span className="vf-docs-brand-compact">VF Docs <span data-vf-visually-hidden="">VyrnForge</span></span>
      </Link>
      <span className="vf-docs-surface">{compact ? 'React · TSX' : 'React · ' + links.channel}</span>
    </div>
    {collapseTools ? <details className="vf-docs-workspace-header-tools"><summary>Search &amp; settings</summary><HeaderTools links={links} theme={theme} change={change} /></details> : <HeaderTools links={links} theme={theme} change={change} />}
  </div></AppShellHeader>;
});
