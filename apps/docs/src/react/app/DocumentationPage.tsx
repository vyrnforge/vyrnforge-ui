import { memo, useEffect } from 'react';
import { AppShell, AppShellBody, AppShellNavigation, AppShellMain, AppShellFooter } from '@vyrnforge/react/app-shell';
import { Link } from '@vyrnforge/react/link';
import { Text } from '@vyrnforge/react/text';
import { body } from '../../../react-reference.mjs';
import { compactWorkspaceUnits } from '../features/developer-studio/review-admission.mjs';
import { ComponentInsightsPanel } from '../features/developer-studio/components/ComponentInsightsPanel.tsx';
import { DocumentationHeader } from './DocumentationHeader.tsx';
import { DocumentationNavigation } from './DocumentationNavigation.tsx';
import { useShellNavigation } from './useShellPreferences.ts';
import { useDocumentationRoute } from './useDocumentationRoute.ts';
import { NavigationStatus, NavigationSkeleton } from './NavigationStatus.tsx';
import type { PageData } from './page-model.ts';

const PageContent = memo(function PageContent({ page }: { page: PageData }) {
  const { view, links, button, toggle, buttonGroup, toggleGroup, layout, typography, icon, image, avatar, divider, badge, chip, list, overlayGuide, motionGuide, requestedTopic, selection, productGuide, gallery } = page;
  return <>{body(view, links, button, toggle, buttonGroup, toggleGroup, layout, typography, icon, image, avatar, divider, badge, chip, list, overlayGuide, motionGuide, requestedTopic, selection, productGuide, gallery)}</>;
});

export function ReactReferencePage(initialPage: PageData) {
  const { page, revision, feedback } = useDocumentationRoute(initialPage);
  const { view, links, productGuide, gallery, selection } = page;
  const compactWorkspace = ['button-group', 'toggle', 'toggle-group', 'guide'].includes(view) || (productGuide?.id === 'split-button' && !view.endsWith('-api')) || Boolean(gallery && compactWorkspaceUnits.has(gallery.kind + ':' + gallery.id)) || (['chip','image','avatar'].includes(view) && compactWorkspaceUnits.has('component:' + view)) || Boolean(productGuide && !view.endsWith('-api') && compactWorkspaceUnits.has(productGuide.kind + ':' + productGuide.id)) || Boolean(selection && !view.endsWith('-api') && compactWorkspaceUnits.has((selection.guideOnly ? 'pattern:' : 'component:') + selection.id));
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
    <AppShell data-vf-docs-shell="" data-vf-docs-react={view} data-vf-docs-workspace-shell={compactWorkspace ? '' : undefined}>
      <DocumentationHeader links={links} compact={compactWorkspace} nav={nav} />
      <AppShellBody className="vf-docs-app-body">
        <AppShellNavigation id="vf-docs-navigation" ref={nav.navRef} hidden={!nav.visible} className="vf-docs-navigation-region">
          <div className="vf-docs-navigation-scroll"><DocumentationNavigation links={links} /></div>
        </AppShellNavigation>
        <AppShellMain id="main" ref={nav.mainRef} tabIndex={-1} className="vf-docs-main">
          <NavigationSkeleton feedback={feedback} />
          <nav className="vf-docs-breadcrumbs" aria-label="Documentation framework"><Link href={links.native}>Native Web</Link><span aria-hidden="true"> / </span><span aria-current="page">React</span></nav>
          <PageContent key={revision} page={page} />
          {!compactWorkspace && links.componentInsights && <ComponentInsightsPanel insights={links.componentInsights} />}
        </AppShellMain>
      </AppShellBody>
      <AppShellFooter className="vf-docs-footer"><Text as="span">VyrnForge React documentation</Text><Text as="span">{links.channel} channel</Text></AppShellFooter>
    </AppShell>
    <NavigationStatus feedback={feedback} />
  </>;
}
