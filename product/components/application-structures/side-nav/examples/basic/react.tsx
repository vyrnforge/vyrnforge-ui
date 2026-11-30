import { createRoot } from 'react-dom/client';
import { SideNav, SideNavGroup, SideNavGroupLabel, SideNavItem, SideNavLink, SideNavList } from '@vyrnforge/react/side-nav';
import { Icon } from '@vyrnforge/react/icon';
import { homeIcon } from '@vyrnforge/icons/home';
import { folderIcon } from '@vyrnforge/icons/folder';
import { settingsIcon } from '@vyrnforge/icons/settings';
import { useState } from 'react';

function Example() {
  const [current, setCurrent] = useState('overview');
  const items = [
    { id: 'overview', label: 'Overview', icon: homeIcon },
    { id: 'projects', label: 'Projects', icon: folderIcon },
    { id: 'settings', label: 'Settings', icon: settingsIcon },
  ];
  return (
    <div style={{ maxInlineSize: '15rem' }}>
      <SideNav aria-label="Workspace">
        <SideNavGroup>
          <SideNavGroupLabel>Workspace</SideNavGroupLabel>
          <SideNavList>
            {items.map(({ id, label, icon }) => (
              <SideNavItem key={id}>
                <SideNavLink href={'#' + id} current={current === id} leading={<Icon icon={icon} />}
                  onClick={(event) => {
                    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                    event.preventDefault();
                    setCurrent(id);
                  }}>{label}</SideNavLink>
              </SideNavItem>
            ))}
          </SideNavList>
        </SideNavGroup>
      </SideNav>
      <p id={current} role="status">Current destination: {current}</p>
    </div>
  );
}
createRoot(document.getElementById('root')!).render(<Example />);
