import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ToggleButton } from '@vyrnforge/react/toggle-button';
import { Icon } from '@vyrnforge/react/icon';
import { boldIcon } from '@vyrnforge/icons/bold';
import { italicIcon } from '@vyrnforge/icons/italic';
import { underlineIcon } from '@vyrnforge/icons/underline';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { tokens } from '@vyrnforge/react';
import '@vyrnforge/web/styles/toggle-button.css';
import '@vyrnforge/web/styles/icon.css';
import '@vyrnforge/web/styles/layout.css';
import '@vyrnforge/web/styles/text.css';

function App() {
  const [pressed, setPressed] = useState(false);
  const [italic, setItalic] = useState(false);
  const [underline, setUnderline] = useState(false);
  return (
    <Flow gap="md">
      <Text as="p" variant="label-md" tone="secondary">Text formatting</Text>
      <Flow direction="inline" gap="xs" wrap="wrap" role="group" aria-label="Text formatting">
        <ToggleButton iconOnly aria-label="Bold" title="Bold" onPressedChange={setPressed}>
          <Icon icon={boldIcon} />
        </ToggleButton>
        <ToggleButton iconOnly aria-label="Italic" title="Italic" onPressedChange={setItalic}>
          <Icon icon={italicIcon} />
        </ToggleButton>
        <ToggleButton iconOnly aria-label="Underline" title="Underline" onPressedChange={setUnderline}>
          <Icon icon={underlineIcon} />
        </ToggleButton>
      </Flow>
      <Text as="p" data-example-preview="bold" style={{
        border: '1px solid ' + tokens.color.borderStrong, padding: tokens.space.sm, background: tokens.color.surface,
        fontWeight: pressed ? tokens.fontWeight.bold : tokens.fontWeight.regular,
        fontStyle: italic ? 'italic' : 'normal', textDecoration: underline ? 'underline' : 'none',
      }}>
        Quarterly financial report
      </Text>
    </Flow>
  );
}

createRoot(document.querySelector('#root')!).render(<App />);
