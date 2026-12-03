import { createRoot } from 'react-dom/client';
import { useState } from 'react';
import { MenuContent, MenuItem, MenuRoot, MenuTrigger } from '@vyrnforge/react/menu';
import '@vyrnforge/react/button';
import { Icon } from '@vyrnforge/react/icon';
import { editIcon } from '@vyrnforge/icons/edit';
import { copyIcon } from '@vyrnforge/icons/copy';
import { folderIcon } from '@vyrnforge/icons/folder';
import { chevronDownIcon } from '@vyrnforge/icons/chevron-down';

export function Example() {
  const [action, setAction] = useState('');
  return (
    <>
      <MenuRoot>
        <MenuTrigger data-vf-button="" data-vf-variant="secondary">
          Actions <Icon icon={chevronDownIcon} />
        </MenuTrigger>
        <MenuContent aria-label="Actions">
          <MenuItem onSelect={() => setAction('Edit')}>
            <span data-vf-menu-leading="" aria-hidden="true">
              <Icon icon={editIcon} />
            </span>
            <span data-vf-menu-label="">Edit</span>
          </MenuItem>
          <MenuItem onSelect={() => setAction('Duplicate')}>
            <span data-vf-menu-leading="" aria-hidden="true">
              <Icon icon={copyIcon} />
            </span>
            <span data-vf-menu-label="">Duplicate</span>
          </MenuItem>
          <MenuItem disabled>
            <span data-vf-menu-leading="" aria-hidden="true">
              <Icon icon={folderIcon} />
            </span>
            <span data-vf-menu-label="">Archive</span>
          </MenuItem>
        </MenuContent>
      </MenuRoot>
      <p role="status">{action ? action + ' requested' : 'Choose an action.'}</p>
    </>
  );
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<Example />);
