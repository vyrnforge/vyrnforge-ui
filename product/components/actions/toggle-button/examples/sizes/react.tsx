import { createRoot } from 'react-dom/client';
import { ToggleButton } from '@vyrnforge/react/toggle-button';
import { Icon } from '@vyrnforge/react/icon';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import '@vyrnforge/web/styles/toggle-button.css';
import '@vyrnforge/web/styles/icon.css';
import '@vyrnforge/web/styles/layout.css';
import '@vyrnforge/web/styles/text.css';

function App() {
  return (
    <Flow gap="md">
      <Text as="p" variant="label-md" tone="secondary">Icon only · small, medium, large</Text>
      <Flow direction="inline" align="center" wrap="wrap" gap="sm" role="group" aria-label="Icon sizes">
        {(['sm', 'md', 'lg'] as const).map((size) => (
          <ToggleButton key={size} size={size} iconOnly
            aria-label={'Bookmark icon (' + size + ')'} title={'Bookmark (' + size + ')'}>
            <Icon icon={bookmarkIcon} size={size} />
          </ToggleButton>
        ))}
      </Flow>
      <Text as="p" variant="label-md" tone="secondary">Text only · small, medium, large</Text>
      <Flow direction="inline" align="center" wrap="wrap" gap="sm" role="group" aria-label="Text sizes">
        {(['sm', 'md', 'lg'] as const).map((size) => (
          <ToggleButton key={size} size={size}
            aria-label={'Bookmark (' + size + ')'}>
            Bookmark
          </ToggleButton>
        ))}
      </Flow>
      <Text as="p" variant="body-sm" tone="secondary">Each size is independently interactive.</Text>
    </Flow>
  );
}

const root = document.querySelector('#root');
if (!root) throw new Error('Missing example root');
createRoot(root).render(<App />);
