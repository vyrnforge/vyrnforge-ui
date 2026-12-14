import { useCallback, useMemo, useState } from 'react';
import { SearchFieldRoot, SearchFieldInput, SearchFieldClear } from '@vyrnforge/react/search-field';
import { Text } from '@vyrnforge/react/text';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { AutoGrid, Flow } from '@vyrnforge/react/layout';
import type { IconVariant, IconShape, IconSize, TextTone } from '@vyrnforge/react/icon';
import { iconEntries } from './catalog.ts';
import { variants, shapes, sizes, tones, type Artwork, type Choice } from './artwork.ts';
import { IconResults } from './IconResults.tsx';
import { IconInspector } from './IconInspector.tsx';

function Chooser<T extends string>({id,title,value,onChange,choices}: {id:string; title:string; value:T; onChange:(value:T)=>void; choices:readonly Choice<T>[]}) {
  return <div className="vf-docs-icon-control"><label htmlFor={id}>{title}</label>
    <NativeSelect id={id} value={value} onChange={event => {
      const option = choices.find(([key]) => key === event.currentTarget.value);
      if (option) onChange(option[0]);
    }}>{choices.map(([key,label]) => <option key={key} value={key}>{label}</option>)}</NativeSelect>
  </div>;
}
const categories: readonly Choice<string>[] = ['All',...new Set(iconEntries.map(entry => entry.category))].map(name => [name,name === 'All' ? 'All categories' : name]);
export function IconExplorer() {
  const [query,setQuery] = useState('');
  const [category,setCategory] = useState('All');
  const [variant,setVariant] = useState<IconVariant>('outlined');
  const [shape,setShape] = useState<IconShape>('rounded');
  const [size,setSize] = useState<IconSize>('md');
  const [tone,setTone] = useState<TextTone>('text');
  const [selectedName,setSelectedName] = useState('search');
  const artwork = useMemo<Artwork>(() => ({variant,shape,size,tone}),[variant,shape,size,tone]);
  const matches = useMemo(() => iconEntries.filter(entry => (category === 'All' || entry.category === category) && entry.name.includes(query.trim().toLowerCase()) && Boolean(entry.definition.variants?.[variant]?.[shape]?.paths?.length)), [category,query,variant,shape]);
  const selected = iconEntries.find(entry => entry.name === selectedName) ?? iconEntries[0];
  const select = useCallback((name:string) => setSelectedName(name),[]);
  return <Flow as="section" gap="lg" className="vf-docs-icon-explorer" aria-labelledby="react-icon-explorer-heading" data-vf-docs-react-icon-explorer="">
    <header>
      <Text as="h2" variant="heading-md" id="react-icon-explorer-heading">Explore the icon catalog</Text>
      <Text as="p">Browse the actual @vyrnforge/icons exports. Every preview uses the public React Icon renderer.</Text>
      <Text as="p">Outlined/filled and rounded/sharp are authored artwork slots; some shapes intentionally share paths, so visual differences vary by icon.</Text>
    </header>
    <AutoGrid gap="sm" minItemSize="10rem" className="vf-docs-icon-controls">
      <div className="vf-docs-icon-control"><label htmlFor="vf-icon-search">Search icons</label>
        <SearchFieldRoot className="vf-docs-icon-search-field" aria-label="Icon catalog search" value={query} onValueChange={setQuery}>
          <SearchFieldInput id="vf-icon-search" placeholder="Search by official name" /><SearchFieldClear aria-label="Clear icon search">Clear</SearchFieldClear>
        </SearchFieldRoot>
      </div>
      <Chooser id="vf-icon-category" title="Category" value={category} onChange={setCategory} choices={categories} />
      <Chooser id="vf-icon-variant" title="Variant" value={variant} onChange={setVariant} choices={variants} />
      <Chooser id="vf-icon-shape" title="Shape" value={shape} onChange={setShape} choices={shapes} />
      <Chooser id="vf-icon-size" title="Size" value={size} onChange={setSize} choices={sizes} />
      <Chooser id="vf-icon-tone" title="Semantic color" value={tone} onChange={setTone} choices={tones} />
    </AutoGrid>
    <Text as="p" role="status" aria-live="polite" className="vf-docs-icon-count" data-vf-docs-icon-count="">{matches.length + ' of ' + iconEntries.length + ' icons shown'}</Text>
    <div className="vf-docs-icon-workspace">
      <IconResults matches={matches} selectedName={selected?.name} artwork={artwork} onSelect={select} />
      {selected && <IconInspector key={selected.name} selected={selected} artwork={artwork} />}
    </div>
    <Text as="p" className="vf-docs-icon-help">All entries here are implemented catalog exports. Duotone, additional weights, animation, automatic RTL artwork mirroring, and remote icon delivery are not supported catalog variants. A renderer does not become an interactive control by adding an Icon.</Text>
  </Flow>;
}
