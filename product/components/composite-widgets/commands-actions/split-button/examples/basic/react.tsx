import { useState } from 'react';
import {
  SplitButtonAction,
  SplitButtonContent,
  SplitButtonItem,
  SplitButtonRoot,
  SplitButtonTrigger,
} from '@vyrnforge/react/split-button';
import { Icon } from '@vyrnforge/react/icon';
import { chevronDownIcon } from '@vyrnforge/icons/chevron-down';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import '@vyrnforge/web/styles/split-button.css';
import '@vyrnforge/web/styles/icon.css';
import '@vyrnforge/web/styles/layout.css';
import '@vyrnforge/web/styles/text.css';

export function Example() {
  const [action, setAction] = useState('No action yet');
  return (
    <Flow gap="sm" align="start">
      <Text variant="title-md">Quarterly report</Text>
      <Text variant="body-sm" tone="secondary">
        Save your work, or choose another save option.
      </Text>
      <SplitButtonRoot>
        <SplitButtonAction onClick={() => setAction('Saved')}>Save</SplitButtonAction>
        <SplitButtonTrigger aria-label="More save options">
          <Icon icon={chevronDownIcon} />
        </SplitButtonTrigger>
        <SplitButtonContent aria-label="Save options">
          <SplitButtonItem onSelect={() => setAction('Saved as copy')}>Save as copy</SplitButtonItem>
          <SplitButtonItem onSelect={() => setAction('Saved as template')}>Save as template</SplitButtonItem>
        </SplitButtonContent>
      </SplitButtonRoot>
      <Text role="status" variant="body-sm" tone="secondary">
        {action}
      </Text>
    </Flow>
  );
}
