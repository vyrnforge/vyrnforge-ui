import { createRoot } from 'react-dom/client';
import { useId, useState } from 'react';
import { colors, tokens } from '@vyrnforge/react';
import {
  ContextMenuRoot,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuItem,
} from '@vyrnforge/react/context-menu';
import { MenuRoot, MenuTrigger, MenuContent, MenuItem } from '@vyrnforge/react/menu';
import '@vyrnforge/react/button';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';

export function Example() {
  const [action, setAction] = useState('');
  const menuId = useId();
  const hintId = useId();
  return (
    <Flow gap="sm">
      <ContextMenuRoot>
        <ContextMenuTrigger
          role="group"
          aria-label="Project file"
          aria-describedby={hintId}
          aria-controls={menuId}
          style={{
            padding: tokens.space.md,
            border: '1px solid ' + colors.borderRequired,
            borderRadius: tokens.radius.surface,
          }}
        >
          <Flow gap="xs">
            <Text>Project file</Text>
            <Text id={hintId} variant="body-sm" tone="secondary">
              Right-click or press Shift+F10.
            </Text>
          </Flow>
        </ContextMenuTrigger>
        <ContextMenuContent id={menuId} aria-label="File commands">
          <ContextMenuItem onSelect={() => setAction('Open')}>Open</ContextMenuItem>
          <ContextMenuItem onSelect={() => setAction('Rename')}>Rename</ContextMenuItem>
          <ContextMenuItem disabled>Archive</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenuRoot>
      <MenuRoot>
        <MenuTrigger data-vf-button="" data-vf-variant="secondary">
          File actions
        </MenuTrigger>
        <MenuContent aria-label="File actions">
          <MenuItem onSelect={() => setAction('Open')}>Open</MenuItem>
          <MenuItem onSelect={() => setAction('Rename')}>Rename</MenuItem>
          <MenuItem disabled>Archive</MenuItem>
        </MenuContent>
      </MenuRoot>
      <Text role="status" variant="body-sm">
        {action ? action + ' requested' : 'Choose a command.'}
      </Text>
    </Flow>
  );
}
const root = document.getElementById('root');
if (root) createRoot(root).render(<Example />);
