import { tokenStyle } from '@vyrnforge/react';
import { createRoot } from 'react-dom/client';
import { AppShell, AppShellBody, AppShellHeader, AppShellMain, AppShellNavigation } from '@vyrnforge/react/app-shell';
import { SideNav, SideNavGroup, SideNavGroupLabel, SideNavItem, SideNavLink, SideNavList } from '@vyrnforge/react/side-nav';
import { Text } from '@vyrnforge/react/text';

function Example() {
  return (
    <AppShell style={{ minBlockSize: '20rem' }}>
      <AppShellHeader><Text as="strong" variant="label-md">Workspace</Text></AppShellHeader>
      <AppShellBody style={tokenStyle({ appShell: { navigationInlineSize: '15rem' } })}>
        <AppShellNavigation>
          <SideNav aria-label="Workspace destinations">
            <SideNavGroup>
              <SideNavGroupLabel>Workspace</SideNavGroupLabel>
              <SideNavList>
                <SideNavItem><SideNavLink href="#overview" current>Overview</SideNavLink></SideNavItem>
                <SideNavItem><SideNavLink href="#projects">Projects</SideNavLink></SideNavItem>
              </SideNavList>
            </SideNavGroup>
          </SideNav>
        </AppShellNavigation>
        <AppShellMain>
          <Text as="h1" id="overview" variant="heading-lg">Overview</Text>
          <Text as="p">The main workspace remains flexible.</Text>
          <Text as="h2" id="projects" variant="heading-md">Projects</Text>
        </AppShellMain>
      </AppShellBody>
    </AppShell>
  );
}
createRoot(document.getElementById('root')!).render(<Example />);
