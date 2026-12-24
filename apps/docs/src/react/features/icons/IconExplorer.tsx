import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SearchFieldRoot, SearchFieldInput, SearchFieldClear } from '@vyrnforge/react/search-field';
import { Text } from '@vyrnforge/react/text';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { AutoGrid, Flow } from '@vyrnforge/react/layout';
import type { IconVariant, IconShape, IconSize, TextTone } from '@vyrnforge/react/icon';
import type { IconEntry } from './icon-model.ts';
import { matchesIcon } from './icon-search.ts';
import { Button } from '@vyrnforge/react/button';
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
export function IconExplorer({ entries }: { entries: readonly IconEntry[] }) {
  const categories = useMemo<Choice<string>[]>(() => [
    ['All', 'All categories'],
    ...Array.from(new Set(entries.map(entry => entry.category)), (name): Choice<string> => [name, name]),
  ], [entries]);
  const workspace = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 68rem)');
    const sync = () => {
      if (!media.matches) dialog.current?.close();
      setCompact(media.matches);
    };
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  const [query,setQuery] = useState('');
  const [category,setCategory] = useState('All');
  const [variant,setVariant] = useState<IconVariant>('outlined');
  const [shape,setShape] = useState<IconShape>('rounded');
  const [size,setSize] = useState<IconSize>('md');
  const [tone,setTone] = useState<TextTone>('text');
  const [selectedName,setSelectedName] = useState('search');
  const artwork = useMemo<Artwork>(() => ({variant,shape,size,tone}),[variant,shape,size,tone]);
  const matches = useMemo(() => entries.filter(entry =>
    (category === 'All' || entry.category === category) && matchesIcon(entry.name, query)
  ), [entries, category, query]);
  const selected = matches.find(entry => entry.name === selectedName) ?? matches[0];
  const select = useCallback((name: string) => {
    setSelectedName(name);
    if (dialog.current) {
      dialog.current.scrollTop = 0;
      dialog.current.showModal();
    } else if (workspace.current && workspace.current.getBoundingClientRect().top < 0) {
      workspace.current.scrollIntoView({ block: 'start' });
    }
  }, []);
  const inspector = selected && <IconInspector key={selected.name} selected={selected} artwork={artwork} />;
  return <Flow as="section" gap="lg" className="vf-docs-icon-explorer" aria-labelledby="react-icon-explorer-heading" data-vf-docs-react-icon-explorer="">
    <header>
      <Text as="h2" variant="heading-md" id="react-icon-explorer-heading">Explore the icon catalog</Text>
      <Text as="p">Select an icon to compare its four styles and copy the React code. Some rounded and sharp shapes share the same geometry.</Text>
    </header>
    <AutoGrid gap="sm" minItemSize="10rem" className="vf-docs-icon-controls">
      <div className="vf-docs-icon-control"><label htmlFor="vf-icon-search">Search icons</label>
        <SearchFieldRoot className="vf-docs-icon-search-field" aria-label="Icon catalog search" value={query} onValueChange={setQuery}>
          <SearchFieldInput id="vf-icon-search" placeholder="Search?" /><SearchFieldClear aria-label="Clear icon search">Clear</SearchFieldClear>
        </SearchFieldRoot>
      </div>
      <Chooser id="vf-icon-category" title="Category" value={category} onChange={setCategory} choices={categories} />
      <Chooser id="vf-icon-variant" title="Variant" value={variant} onChange={setVariant} choices={variants} />
      <Chooser id="vf-icon-shape" title="Shape" value={shape} onChange={setShape} choices={shapes} />
      <Chooser id="vf-icon-size" title="Size" value={size} onChange={setSize} choices={sizes} />
      <Chooser id="vf-icon-tone" title="Semantic color" value={tone} onChange={setTone} choices={tones} />
    </AutoGrid>
    <Text as="p" role="status" aria-live="polite" className="vf-docs-icon-count" data-vf-docs-icon-count="">{matches.length + ' of ' + entries.length + ' icons shown'}</Text>
    <div className="vf-docs-icon-workspace" ref={workspace}>
      <IconResults matches={matches} selectedName={compact ? undefined : selected?.name} artwork={artwork} onSelect={select} />
      {compact ? (
        <dialog ref={dialog} className="vf-docs-icon-dialog" aria-label="Icon details">
          <form method="dialog"><Button type="submit" size="sm" variant="secondary">Close</Button></form>
          {inspector}
        </dialog>
      ) : inspector}
    </div>
  </Flow>;
}
