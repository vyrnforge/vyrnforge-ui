import { createRoot } from 'react-dom/client';
import { useState } from 'react';
import { MenuContent, MenuItem, MenuRoot, MenuTrigger } from '@vyrnforge/react/menu';
import '@vyrnforge/react/button';

export function Example() {
  const [action, setAction] = useState('');
  return (
    <>
      <MenuRoot>
        <MenuTrigger data-vf-button="" data-vf-variant="secondary">
          Actions
        </MenuTrigger>
        <MenuContent aria-label="Actions">
          <MenuItem onSelect={() => setAction('Edit')}>Edit</MenuItem>
          <MenuItem onSelect={() => setAction('Duplicate')}>Duplicate</MenuItem>
          <MenuItem disabled>Archive</MenuItem>
        </MenuContent>
      </MenuRoot>
      <p role="status">{action ? action + ' requested' : 'Choose an action.'}</p>
    </>
  );
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<Example />);
