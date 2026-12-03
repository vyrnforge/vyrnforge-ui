import { createRoot } from 'react-dom/client';
import { useState } from 'react';
import { MenubarRoot, MenubarMenu, MenubarTrigger, MenubarContent, MenubarItem } from '@vyrnforge/react/menubar';
import { MenuRoot, MenuTrigger, MenuContent, MenuSeparator } from '@vyrnforge/react/menu';
import { Text } from '@vyrnforge/react/text';
import { Icon } from '@vyrnforge/react/icon';
import { folderIcon } from '@vyrnforge/icons/folder';
import { editIcon } from '@vyrnforge/icons/edit';

export function Example() {
  const [action, setAction] = useState('');
  return (
    <>
      <MenubarRoot aria-label="Workspace commands">
        <MenubarMenu>
          <MenubarTrigger>File</MenubarTrigger>
          <MenubarContent aria-label="File">
            <MenubarItem onSelect={() => setAction('Open')}>
              <span data-vf-menu-leading="" aria-hidden="true">
                <Icon icon={folderIcon} />
              </span>
              <span data-vf-menu-label="">Open</span>
            </MenubarItem>
            <MenuRoot>
              <MenuTrigger>Export</MenuTrigger>
              <MenuContent aria-label="Export options">
                <MenubarItem onSelect={() => setAction('CSV')}>CSV</MenubarItem>
                <MenubarItem onSelect={() => setAction('PDF')}>PDF</MenubarItem>
              </MenuContent>
            </MenuRoot>
            <MenuSeparator />
            <MenubarItem disabled>Archive</MenubarItem>
          </MenubarContent>
        </MenubarMenu>
        <MenubarMenu>
          <MenubarTrigger>Edit</MenubarTrigger>
          <MenubarContent aria-label="Edit">
            <MenubarItem onSelect={() => setAction('Rename')}>
              <span data-vf-menu-leading="" aria-hidden="true">
                <Icon icon={editIcon} />
              </span>
              <span data-vf-menu-label="">Rename</span>
            </MenubarItem>
          </MenubarContent>
        </MenubarMenu>
      </MenubarRoot>
      <Text role="status" variant="body-sm">
        {action ? action + ' requested' : 'Choose a command.'}
      </Text>
    </>
  );
}
const root = document.getElementById('root');
if (root) createRoot(root).render(<Example />);
