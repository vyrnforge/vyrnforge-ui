import { memo, useEffect } from 'react';
import { AppShell, AppShellBody, AppShellNavigation, AppShellMain, AppShellFooter } from '@vyrnforge/react/app-shell';
import { Link } from '@vyrnforge/react/link';
import { Text } from '@vyrnforge/react/text';
import { ReferenceContent } from '../features/reference/ReferenceContent.tsx';
import { ComponentInsightsPanel } from '../features/developer-studio/components/ComponentInsightsPanel.tsx';
import { DocumentationHeader } from './DocumentationHeader.tsx';
import { DocumentationNavigation } from './DocumentationNavigation.tsx';
import { useShellNavigation } from './useShellPreferences.ts';
import { useDocumentationRoute } from './useDocumentationRoute.ts';
import { NavigationStatus, NavigationSkeleton } from './NavigationStatus.tsx';
import { StudioWorkspaceContext, usesStudioWorkspace } from '../features/developer-studio/state/StudioWorkspace.ts';
import type { PageData } from './page-model.ts';

const PageContent = memo(function PageContent({ page }: { page: PageData }) {
  return <ReferenceContent page={page} />;
});

export function ReactReferencePage(initialPage: PageData) {
  const { page, revision, feedback } = useDocumentationRoute(initialPage);
  const { view, links } = page;
  const compactWorkspace = links.studioPage?.compact === true;
  const playground = compactWorkspace && usesStudioWorkspace(links.studioPage);
  const nav = useShellNavigation(compactWorkspace);
  useEffect(() => { document.documentElement.dataset.vfReactHydrated = 'true'; }, []);
  useEffect(() => { if (revision && nav.mobile) nav.setExpanded(false); }, [revision, nav.mobile, nav.setExpanded]);
  // On an accepted navigation intent, dismiss the mobile navigation immediately
  // so the pending destination is visible. Later timer phases must not close a
  // menu reopened by the user. No subscription-driven page/specimen rerender.
  useEffect(() => feedback.subscribe(() => {
    if (feedback.getSnapshot().phase !== 'waiting' || !nav.mobile || !nav.expanded) return;
    if (nav.navRef.current?.contains(document.activeElement)) nav.menuRef.current?.focus({ preventScroll: true });
    nav.setExpanded(false);
    window.scrollTo(0, 0);
  }), [feedback, nav.mobile, nav.expanded, nav.navRef, nav.menuRef, nav.setExpanded]);
  return <>
    <Link className="vf-docs-skip" href="#main">Skip to content</Link>
    <AppShell data-vf-docs-shell="" data-vf-docs-react={view} data-vf-docs-studio-shell={playground ? '' : undefined} data-vf-docs-workspace-shell={compactWorkspace ? '' : undefined}>
      <DocumentationHeader playground={playground} links={links} compact={compactWorkspace} nav={nav} />
      <AppShellBody className="vf-docs-app-body">
        <AppShellNavigation id="vf-docs-navigation" ref={nav.navRef} hidden={!nav.visible} className="vf-docs-navigation-region">
          <div className="vf-docs-navigation-scroll"><DocumentationNavigation playground={playground} links={links} /></div>
        </AppShellNavigation>
        <AppShellMain id="main" ref={nav.mainRef} tabIndex={-1} className="vf-docs-main">
          <NavigationSkeleton feedback={feedback} />
          {!playground && <nav className="vf-docs-breadcrumbs" aria-label="Documentation framework"><Link href={links.native}>Native Web</Link><span aria-hidden="true"> / </span><span aria-current="page">React</span></nav>}
          <StudioWorkspaceContext.Provider value={playground}>
            <PageContent key={revision} page={page} />
          </StudioWorkspaceContext.Provider>
          {!compactWorkspace && links.componentInsights && <ComponentInsightsPanel insights={links.componentInsights} />}
        </AppShellMain>
      </AppShellBody>
      {!playground && <AppShellFooter className="vf-docs-footer"><Text as="span">VyrnForge React documentation</Text><Text as="span">{links.channel} channel</Text></AppShellFooter>}
    </AppShell>
    <NavigationStatus feedback={feedback} />
  </>;
}
