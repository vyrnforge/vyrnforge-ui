import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Autocomplete, Checkbox, Flow, Icon, Input, NativeSelect, NumberField, Radio,
  SearchFieldClear, SearchFieldInput, SearchFieldRoot, SegmentedControlItem, SegmentedControlRoot,
  Select, Switch, Text, Textarea, TextField, ToggleButton, ToolbarButton, ToolbarRoot,
} from '@vyrnforge/react';
import { Button } from '@vyrnforge/react/button';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';
import '@vyrnforge/web/styles/foundation.css';
import './example.css';

const sizes = [undefined, 'sm', 'md', 'lg'] as const;
const sizeLabels = ['Inherited', 'Small', 'Medium', 'Large'] as const;
const projectOptions = ['Atlas', 'Beacon', 'Forge'];
const statusOptions = [
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
];

function App() {
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable');
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('light');
  const [direction, setDirection] = useState<'ltr' | 'rtl'>('ltr');
  const [notice, setNotice] = useState('Actions are local to this example.');

  return (
    <section
      aria-labelledby="density-gallery-title"
      className="vf-density-gallery"
      data-vf-theme={theme}
      data-vf-density={density}
      dir={direction}
    >
      <header className="vf-density-gallery__header">
        <Text as="h1" variant="heading-lg" id="density-gallery-title">Control rhythm</Text>
        <Text as="p" variant="body-md">
          Compare real controls in a shared environment. Explicit sizes stay independent of inherited density.
        </Text>
        <Flow className="vf-density-gallery__environment">
          <label htmlFor="gallery-appearance">
            Appearance
            <NativeSelect id="gallery-appearance" value={theme} onChange={(event) => setTheme(event.currentTarget.value as typeof theme)}>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="system">System</option>
            </NativeSelect>
          </label>
          <label htmlFor="button-density">
            Density
            <NativeSelect id="button-density" value={density} onChange={(event) => setDensity(event.currentTarget.value as typeof density)}>
              <option value="comfortable">Comfortable</option>
              <option value="compact">Compact</option>
            </NativeSelect>
          </label>
          <label htmlFor="gallery-direction">
            Direction
            <NativeSelect id="gallery-direction" value={direction} onChange={(event) => setDirection(event.currentTarget.value as typeof direction)}>
              <option value="ltr">LTR</option>
              <option value="rtl">RTL</option>
            </NativeSelect>
          </label>
        </Flow>
      </header>

      <section className="vf-density-gallery__panel" aria-labelledby="density-comparison-title">
        <Text as="h2" variant="heading-sm" id="density-comparison-title">01 / Size comparison</Text>
        <Text as="p" variant="body-sm">
          At the default text scale: inherited controls target 40 or 32 px; explicit small, medium and large target 32, 40 and 48 px.
        </Text>
        {sizes.map((size, index) => (
          <section key={size ?? 'auto'} className="vf-density-gallery__size-row" data-density-size={size ?? 'auto'}
            aria-label={sizeLabels[index]}>
            <Text as="h3" variant="body-md">{sizeLabels[index]}</Text>
            <Flow className="vf-density-gallery__comparison">
              <Button type="button" size={size} onClick={() => setNotice('Apply command activated.')}>Apply</Button>
              <ToggleButton size={size}>Pin</ToggleButton>
              <Input fieldSize={size} aria-label={`Search ${size ?? 'auto'}`} placeholder="Search" />
              <NativeSelect fieldSize={size} aria-label={`Status ${size ?? 'auto'}`}>
                <option>Active</option>
                <option>Paused</option>
              </NativeSelect>
              <Switch size={size} label={`Enabled ${size ?? 'auto'}`} />
            </Flow>
          </section>
        ))}
      </section>

      <section className="vf-density-gallery__panel" aria-labelledby="density-commands-title">
        <Text as="h2" variant="heading-sm" id="density-commands-title">02 / Search and commands</Text>
        <Text as="p" variant="body-sm">Mix a search field, filters and commands without imposing a fixed row height.</Text>
        <Flow className="vf-density-gallery__search" direction="inline" wrap="wrap" align="center" gap="sm">
          <SearchFieldRoot defaultValue="forge" className="vf-density-gallery__query" aria-label="Project search">
            <SearchFieldInput aria-label="Search projects" />
            <SearchFieldClear aria-label="Clear project search" />
          </SearchFieldRoot>
          <NativeSelect aria-label="Filter status">
            <option>All</option>
            <option>Active</option>
          </NativeSelect>
          <Button type="button" onClick={() => setNotice('Search command activated.')}>Search</Button>
        </Flow>
        <Flow direction="inline" wrap="wrap" align="center" gap="sm">
          <ToolbarRoot aria-label="Project commands" className="vf-density-gallery__toolbar">
            <ToolbarButton onClick={() => setNotice('Refresh command activated.')}>Refresh</ToolbarButton>
            <ToolbarButton onClick={() => setNotice('Export command activated.')}>Export</ToolbarButton>
          </ToolbarRoot>
          <Button type="button" variant="secondary" onClick={() => setNotice('Saved locally.')}>
            <Icon icon={bookmarkIcon} /> Save
          </Button>
          <Button type="button" variant="ghost" iconOnly aria-label="Bookmark project" onClick={() => setNotice('Bookmark command activated.')}>
            <Icon icon={bookmarkIcon} />
          </Button>
        </Flow>
      </section>

      <section className="vf-density-gallery__panel" aria-labelledby="density-fields-title">
        <Text as="h2" variant="heading-sm" id="density-fields-title">03 / Form composition</Text>
        <Text as="p" variant="body-sm">Single-line editors inherit the shared rhythm. Multiline fields and native picker affordances retain their own geometry.</Text>
        <Flow className="vf-density-gallery__fields">
          <TextField label="Name" defaultValue="Atlas" />
          <Select label="Status" defaultValue="active" options={statusOptions} fullWidth />
          <Autocomplete label="Project" options={projectOptions} toggleLabel="Show projects" />
          <NumberField label="Quantity" defaultValue={2} stepControls="native" />
          <NumberField label="Priority" defaultValue={3} stepControls="stacked" incrementLabel="Increase priority" decrementLabel="Decrease priority" />
          <label>
            Notes
            <Textarea rows={3} defaultValue="Review changes" />
          </label>
        </Flow>
        <Flow direction="inline" wrap="wrap" align="center" gap="sm">
          <Button type="button" onClick={() => setNotice('Changes saved locally.')}>Save changes</Button>
          <Button type="button" variant="secondary" onClick={() => setNotice('Cancel command activated.')}>Cancel</Button>
        </Flow>
      </section>

      <section className="vf-density-gallery__panel" aria-labelledby="density-choices-title">
        <Text as="h2" variant="heading-sm" id="density-choices-title">04 / Choices and exceptions</Text>
        <Text as="p" variant="body-sm">Choice targets, switch artwork and multiline editors are not forced into one visual size.</Text>
        <Flow direction="inline" wrap="wrap" align="center" gap="sm">
          <label className="vf-density-gallery__choice"><Checkbox defaultChecked /> Archived</label>
          <label className="vf-density-gallery__choice"><Radio name="priority" defaultChecked /> Primary</label>
          <label className="vf-density-gallery__choice"><Radio name="priority" /> Other</label>
          <Switch label="Notify" defaultChecked />
        </Flow>
        <SegmentedControlRoot aria-label="View mode" defaultValue="list">
          <SegmentedControlItem value="list">List</SegmentedControlItem>
          <SegmentedControlItem value="table">Table</SegmentedControlItem>
        </SegmentedControlRoot>
        <Flow className="vf-density-gallery__nested" data-vf-density="comfortable">
          <Text as="p" variant="body-sm">Nested comfortable scope</Text>
          <Button type="button" variant="secondary" onClick={() => setNotice('Nested command activated.')}>Apply</Button>
        </Flow>
      </section>
      <Text as="p" role="status" data-gallery-notice="" variant="body-sm">{notice}</Text>
    </section>
  );
}

createRoot(document.querySelector('#root')!).render(<App />);
