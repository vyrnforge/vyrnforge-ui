import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button } from '@vyrnforge/react/button';
import { Input } from '@vyrnforge/react/input';
import { ToggleButton } from '@vyrnforge/react/toggle-button';
import { Switch } from '@vyrnforge/react/switch';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import '@vyrnforge/web/styles/foundation.css';
import '@vyrnforge/web/styles/button.css';
import '@vyrnforge/web/styles/input.css';
import '@vyrnforge/web/styles/toggle-button.css';
import '@vyrnforge/web/styles/switch.css';
import '@vyrnforge/web/styles/native-select.css';
import '@vyrnforge/web/styles/layout.css';
import '@vyrnforge/web/styles/text.css';

function App() {
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable');
  return (
    <Flow as="section" gap="md" data-vf-density={density}>
      <Flow gap="xs">
        <label htmlFor="button-density">Density</label>
        <NativeSelect id="button-density" value={density}
          onChange={event => setDensity(event.currentTarget.value as 'comfortable' | 'compact')}>
          <option value="comfortable">Comfortable</option>
          <option value="compact">Compact</option>
        </NativeSelect>
      </Flow>
      <Text as="h2" variant="heading-sm">Independent sizes</Text>
      {([undefined, 'sm', 'md', 'lg'] as const).map(size => (
        <Flow key={size ?? 'auto'} gap="xs" data-density-size={size ?? 'auto'}>
          <Text as="h3" variant="heading-sm">{size ?? 'Automatic (inherits density)'}</Text>
          <Flow direction="inline" wrap="wrap" align="center" gap="sm">
            <Button type="button" size={size}>Apply</Button>
            <ToggleButton size={size}>Pin</ToggleButton>
            <Input fieldSize={size} aria-label={`Search ${size ?? 'auto'}`} placeholder="Search" style={{ inlineSize: '8rem' }} />
            <NativeSelect fieldSize={size} aria-label={`Status ${size ?? 'auto'}`}><option>Active</option><option>Paused</option></NativeSelect>
            <Switch size={size} label={`Enabled ${size ?? 'auto'}`} />
          </Flow>
        </Flow>
      ))}
    </Flow>
  );
}
createRoot(document.querySelector('#root')!).render(<App />);
