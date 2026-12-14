import { ToggleButton } from '@vyrnforge/react/toggle-button';
import { Code, CodeBlock } from '@vyrnforge/react/code';
import { Link } from '@vyrnforge/react/link';
import { useEffect, useReducer, useState } from 'react';
import { renderThemeCss, colors } from '@vyrnforge/react';
import type { ColorRole, ThemeDefinition } from '@vyrnforge/react';
import { catalog, themeableColorRoles, foundationEntries, tokenId, friendly, themeDefinitions, themeValue, contrast, effectiveTokenValue, savedTheme, savedThemes, storeTheme } from './theme-authoring.ts';
import { Textarea } from '@vyrnforge/react/textarea';
import { Button } from '@vyrnforge/react/button';
import { Input } from '@vyrnforge/react/input';
import { FileInput } from '@vyrnforge/react/file-input';
import { Checkbox } from '@vyrnforge/react/checkbox';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { Slider } from '@vyrnforge/react/slider';
import { Text } from '@vyrnforge/react/text';
import { Flow } from '@vyrnforge/react/layout';
import { Segment, Picker } from './ThemeStudioControls.tsx';
import { PreviewScene } from './ThemeStudioPreview.tsx';
import { presets, modes, defaultDraft, validSlug, validHex, permittedValue, permittedHint, historyReducer, importLegacyDraft, parseDraft, serializeDraft, draftSchema } from '../../../shared/theme-studio/draft-model.ts';

import type { CatalogEntry } from './theme-authoring.ts';
import type { ThemeDraft, ThemeMode, ThemeHistory } from '../../../shared/theme-studio/draft-model.ts';
import { downloadText } from './download-text.ts';

const categories = [['colors','Colors'],['typography','Typography'],['spacing','Spacing'],['sizing','Sizing & density'],['shape','Shape & borders'],['elevation','Elevation'],['motion','Motion'],['components','Components']] as const;
type Category = typeof categories[number][0];
const componentGroups = { SideNav: ['navigation'], FAB: ['fab','control','radius','fontSize','fontWeight','shadow','motion','space'], Button: ['control','radius','fontWeight','fontSize','motion'], Checkbox: ['space','motion'], Radio: ['space','motion'], Switch: ['switch','control','motion','space'], Input: ['input','editor','control'], Textarea: ['textarea','editor','control'], TextField: ['textField','editor','control'], NumberField: ['textField','editor','control'], NativeSelect: ['editor','control'], Select: ['editor','textField','control','space'], Autocomplete: ['editor','textField','input','control','space','loading','motion','shadow'], Slider: ['slider','control'], Rating: ['rating'], Tooltip: ['tooltip','shadow'], Progress: ['progress'], Skeleton: ['skeleton'], Loading: ['loading','motion'] };
type ComponentName = keyof typeof componentGroups;
const componentNames = Object.keys(componentGroups) as ComponentName[];
type ExportFormat = 'function' | 'css' | 'json' | 'schema' | 'ai';
interface ThemeBuilderLinks {
  themes: string;
  tokens: string;
  themePropertyContracts?: Readonly<Record<string, { tokens: readonly { name: string; category: string }[] }>>;
}
function requiredEntry(id: string): CatalogEntry {
  const entry = catalog[id];
  if (!entry) throw new Error('Unknown admitted theme token: ' + id);
  return entry;
}
function firstFoundationId() {
  const entry = foundationEntries[0];
  if (!entry) throw new Error('Theme Studio has no admitted foundation tokens');
  return entry[0];
}
function errorText(error: unknown) { return error instanceof Error ? error.message : String(error); }
const groups = ['All', 'Accent', 'Surfaces', 'Text', 'Borders', 'Feedback', 'Danger', 'Focus', 'Disabled'];
const groupFor = (role: ColorRole) => (role.startsWith('accent') || role === 'onAccent') ? 'Accent' :
  role.startsWith('surface') ? 'Surfaces' : ['text', 'muted', 'subtle'].includes(role) ? 'Text' :
  role.startsWith('border') ? 'Borders' : role.startsWith('danger') ? 'Danger' :
  /^(success|warning|info)/.test(role) ? 'Feedback' :
  role.startsWith('focus') ? 'Focus' : 'Disabled';
function TokenList({ roles, selected, onSelect, theme }: { roles: readonly ColorRole[]; selected: ColorRole; onSelect: (role: ColorRole) => void; theme: ThemeDefinition }) {
  return <div className="vf-docs-builder-role-list" data-vf-docs-builder-roles="" aria-label="Semantic color roles">
    {roles.length ? roles.map((role) => <ToggleButton type="button" key={role} className="vf-docs-studio-token" pressed={selected === role}
      onClick={() => onSelect(role)}>
      <span className="vf-docs-studio-token-swatch" style={{ backgroundColor: themeValue(theme, role) }}
        aria-hidden="true" />
      <Text as="span">
        <Text as="strong" variant="label-md">{friendly(role)}</Text>
        <Code>{themeValue(theme, role)}</Code>
      </Text>
    </ToggleButton>) :
      <Text as="p" className="vf-docs-builder-empty">No matching tokens. Clear a filter to see more.</Text>}
  </div>;
}
function AccentContrast({ theme }: { theme: ThemeDefinition }) {
  const foreground = themeValue(theme, 'onAccent');
  const background = themeValue(theme, 'accent');
  const ratio = contrast(foreground, background);
  return <div className="vf-docs-studio-contrast" data-vf-docs-builder-contrast={theme.appearance}>
    <span className="vf-docs-studio-contrast-dot" style={{ backgroundColor: background }} aria-hidden="true" />
    <div>
      <Text as="strong" variant="label-md">{theme.appearance + ' accent · ' + ratio.toFixed(2) + ':1'}</Text>
      <Text as="p">
        {ratio >= 4.5 ? 'Accent meets 4.5:1 for normal text' :
        'Accent below 4.5:1 for normal text'}
      </Text>
      {([['Text on surface','text','surface'],['Muted text on surface','muted','surface'],['Focus on surface','focus','surface'],['Accent hover','onAccent','accentHover'],['Accent pressed','onAccent','accentPressed']] as const).map(([label,fg,bg]) => { const threshold = fg === 'focus' ? 3 : 4.5; const value = contrast(themeValue(theme,fg),themeValue(theme,bg)); return <Text key={label} as="p" variant="body-sm">{label + ': ' + value.toFixed(2) + ':1 · ' + (value >= threshold ? 'Pass' : 'Review')}</Text>; })}
    </div>
    <Text as="span" className="vf-docs-studio-contrast-state">{ratio >= 4.5 ? 'Pass' : 'Review'}</Text>
  </div>;
}
export function ThemeBuilder({ links }: { links: ThemeBuilderLinks }) {
  const [history, dispatch] = useReducer(historyReducer, null, (): ThemeHistory => ({ past: [], present: defaultDraft(), future: [] }));
  const draft = history.present;
  const edit = (update: (draft: ThemeDraft) => ThemeDraft) => dispatch({ type: 'edit', update });
  const [appearance, setAppearance] = useState<ThemeMode>('light');
  const [advanced, setAdvanced] = useState(false);
  const [direction, setDirection] = useState<'ltr' | 'rtl'>('ltr');
  const [previewAppearance, setPreviewAppearance] = useState<'compare' | ThemeMode>('compare');
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable');
  const [viewport, setViewport] = useState<'auto' | 'mobile'>('auto');
  const [foundationQuery, setFoundationQuery] = useState('');
  const [foundationId, setFoundationId] = useState(firstFoundationId);
  const [foundationValue, setFoundationValue] = useState('');
  const [foundationCategory, setFoundationCategory] = useState('all');
  const [saved, setSaved] = useState<ThemeDraft[]>([]);
  const [savedName, setSavedName] = useState('');
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');
  const [role, setRole] = useState<ColorRole>('accent');
  const [group, setGroup] = useState('All');
  const [query, setQuery] = useState('');
  const [changedOnly, setChangedOnly] = useState(false);
  const [category, setCategory] = useState<Category>('colors');
  const [component, setComponent] = useState<ComponentName>('Button');
  const [componentQuery, setComponentQuery] = useState('');
  const [componentToken, setComponentToken] = useState('control-height-md');
  const [componentValue, setComponentValue] = useState('');
  const [scene, setScene] = useState<'context' | 'dashboard' | 'form' | 'feedback'>('context');
  const [format, setFormat] = useState<ExportFormat>('function');
  const [status, setStatus] = useState('');
  const [exportStatus, setExportStatus] = useState('');
  const { name, preset: palette, radius, paletteOverrides: custom } = draft;
  const shade = draft.shades[appearance];
  const setName = (value: string) => edit(previous => ({ ...previous, name: value }));
  const setPalette = (value: string) => { const selected = presets.find(preset => preset.id === value); if (selected) edit(previous => ({ ...previous, preset: selected.id, paletteOverrides: {} })); };
  const setShade = (value: string) => edit(previous => ({ ...previous, shades: { ...previous.shades, [appearance]: value } }));
  const setRadius = (value: number) => edit(previous => ({ ...previous, radius: value }));
  const setOverride = (id: string, value: string | undefined) => edit(previous => {
    const entries = { ...previous.overrides[appearance] };
    if (value === undefined) delete entries[id];
    else entries[id] = value;
    return { ...previous, overrides: { ...previous.overrides, [appearance]: entries } };
  });
  useEffect(() => {
    try { setSaved(savedThemes(window.localStorage)); } catch { setStatus('Local theme library unavailable'); }
    const imported = importLegacyDraft(new URLSearchParams(window.location.search).get('draft'), catalog);
    if (imported) {
      dispatch({ type: 'replace', draft: imported });
      setStatus('Palette imported from the previous Theme Studio.');
    }
  }, []);
  const preset = presets.find(p => p.id === palette) ?? presets[0];
  const shades: Record<string, string> = { ...preset.shades, ...custom };
  const shadeColor = shades[shade];
  if (shadeColor === undefined) throw new Error('Invalid Theme Studio shade: ' + shade);
  const definitions = themeDefinitions(draft);
  const current = definitions[appearance].theme;
  const key = tokenId(colors[role]);
  const overridden = Object.hasOwn(draft.overrides[appearance], key);
  const value = themeValue(current, role);
  const foundFoundation = requiredEntry(foundationId);
  const shownFoundation = foundationEntries.filter(([id, entry]) =>
    (foundationCategory === 'all' || entry.group === foundationCategory) &&
    (!changedOnly || Object.hasOwn(draft.overrides[appearance], id)) &&
    (id + ' ' + entry.description).toLowerCase().includes(foundationQuery.trim().toLowerCase()));
  const foundationOptions: [string, CatalogEntry][] = shownFoundation.some(([id]) => id === foundationId) ? shownFoundation : [...shownFoundation, [foundationId, foundFoundation]];
  const existingFoundation = draft.overrides[appearance][foundationId];
  const currentFoundation = effectiveTokenValue(current, foundationId);
  // Preview names are presentation labels, not Product Graph identities.
  // FAB is a Button-family presentation with distinct styling; do not apply
  // ordinary Button roles to it. Autocomplete belongs to the Combobox owner.
  const ownerId = component === 'FAB' ? null : component === 'Autocomplete' ? 'combobox' :
    component.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
  const reviewedProperties = ownerId ? links.themePropertyContracts?.[ownerId] : undefined;
  const componentEntries: [string, CatalogEntry][] = reviewedProperties ? reviewedProperties.tokens.map(({name}): [string, CatalogEntry] => {
    const id = name.slice('--vf-'.length);
    if (!Object.hasOwn(catalog, id)) throw new Error('Unknown admitted theme token: ' + name);
    return [id, requiredEntry(id)];
  }) : foundationEntries.filter(([id, entry]) => {
    if (!componentGroups[component].includes(entry.group)) return false;
    if (component === 'Checkbox' || component === 'Radio') return ['space-xs','space-lg','control-motion-duration','motion-easing-standard'].includes(id);
    if (component === 'FAB' && entry.group === 'control') return !id.startsWith('control-height-');
    if (component === 'Tooltip' && entry.group === 'shadow') return id === 'shadow-sm';
    if (component === 'Switch' && entry.group === 'control') return ['control-height-sm','control-height-md','control-height-lg','control-radius'].includes(id);
    if (component === 'Slider' && entry.group === 'control') return ['control-height-sm','control-height-md','control-height-lg','control-font-family'].includes(id);
    return true;
  });
  const selectedEntry = componentEntries.find(([id]) => id === componentToken) ?? componentEntries[0];
  if (!selectedEntry) throw new Error('No admitted theme properties for ' + component);
  const [selectedComponentToken, componentEntry] = selectedEntry;
  const componentCurrent = effectiveTokenValue(current, selectedComponentToken);
  const componentOverride = draft.overrides[appearance][selectedComponentToken];
  const sharedComponentToken = componentEntry.color || ['control','radius','fontWeight','fontSize','fontFamily','lineHeight','motion','shadow','editor','space'].includes(componentEntry.group);
  const componentTokenLabel = (entry: CatalogEntry) => entry.color ? friendly(entry.role) : friendly(entry.group) + ' / ' + friendly(entry.key);
  const componentOptions = reviewedProperties ? [...new Set(reviewedProperties.tokens.map(item => item.category))].map(category =>
    <optgroup key={category} label={category.charAt(0).toUpperCase() + category.slice(1)}>
    {reviewedProperties.tokens.filter(item => item.category === category).map(item => {
        const id = item.name.slice('--vf-'.length);
        return <option key={id} value={id}>{componentTokenLabel(requiredEntry(id))}</option>;
      })}
  </optgroup>) : componentEntries.map(([id, entry]) => <option key={id} value={id}>{componentTokenLabel(entry)}</option>);
  const visible = themeableColorRoles.filter((item) =>
    (group === 'All' || groupFor(item) === group) &&
    friendly(item).includes(query.trim().toLowerCase()) &&
    (!changedOnly || Object.hasOwn(draft.overrides[appearance], tokenId(colors[item]))));
  const overrideCount = modes.reduce((count, mode) => count + Object.keys(draft.overrides[mode]).length, 0);
  const valid = validSlug(name);
  const ts = "import { createTheme, renderThemeCss } from '@vyrnforge/react';\n\n" +
    modes.map((mode) => 'export const ' + mode + 'Theme = createTheme(' +
      JSON.stringify(definitions[mode].options, null, 2) + ');').join('\n\n') +
    "\n\nexport const themeCss = [lightTheme, darkTheme].map(renderThemeCss).join('\\n');";
  const css = modes.map((mode) => renderThemeCss(definitions[mode].theme)).join('\n');
  const json = valid ? serializeDraft(draft, catalog) : '';
  const schema = JSON.stringify(draftSchema(catalog), null, 2);
  const ai = 'Customize this VyrnForge Theme Studio v1 draft. Return JSON only, preserve schemaVersion, use only listed token IDs, keep light and dark independent, and check contrast. Do not add CSS variables or preview settings.\n\nSCHEMA\n' + schema + '\n\nDRAFT\n' + json;
  const source = { function: ts, css, json, schema, ai }[format];
  const simpleChoice = (id: string, label: string, choices: readonly (readonly [string, string])[]) => {
    const selected = draft.overrides[appearance][id] ?? '';
    const effective = effectiveTokenValue(current, id);
    const inherited = !selected ? effective : effectiveTokenValue(themeDefinitions({ ...draft, overrides: { ...draft.overrides,
      [appearance]: Object.fromEntries(Object.entries(draft.overrides[appearance]).filter(([key]) => key !== id)) } })[appearance].theme, id);
    return <div key={id} className="vf-docs-studio-setting">
    <label className="vf-docs-studio-field">
      <Text as="span">{label}</Text>
      <NativeSelect aria-label={label}
        value={!selected || choices.some(([value]) => value === selected) ? selected : 'custom'}
        onChange={e => setOverride(id, e.target.value || undefined)}>
        <option value="">{'Inherited · ' + (choices.find(([value]) => value === inherited)?.[1] ?? inherited ?? 'CSS fallback')}</option>
        {choices.map(([value, title]) => <option key={value} value={value}>{title + ' · ' + value}</option>)}
        {selected && !choices.some(([value]) => value === selected) ? <option value="custom" disabled>{'Custom · ' + selected}</option> : null}
      </NativeSelect>
    </label>
    <Text as="p" variant="body-sm" tone="secondary">
      {(selected ? 'Theme override' : 'Inherited') + ' · ' + (effective ?? 'Component CSS fallback')}
    </Text>
  </div>;
  };
  const chooseCategory = (next: Category) => { setCategory(next); setScene('context'); };
  const componentEditor = () => <Flow gap="sm">
    <label className="vf-docs-studio-field">
      <Text as="span">Find component</Text>
      <Input type="search" aria-label="Find component" value={componentQuery}
        onChange={e => setComponentQuery(e.target.value)} />
    </label>
    <label className="vf-docs-studio-field">
      <Text as="span">Component</Text>
      <NativeSelect aria-label="Component" value={component}
        onChange={e => { const selected = componentNames.find(name => name === e.target.value); if (!selected) return; setComponent(selected); setComponentToken(''); setComponentValue(''); setScene('context'); }}>
        {componentNames.filter(name => name === component || name.toLowerCase().includes(componentQuery.trim().toLowerCase())).map(name => <option key={name} value={name}>{name}</option>)}
      </NativeSelect>
    </label>
    <label className="vf-docs-studio-field">
      <Text as="span">Component theme property</Text>
      <NativeSelect aria-label="Component theme property" value={selectedComponentToken}
        onChange={e => { setComponentToken(e.target.value); setComponentValue(''); }}>
        {componentOptions}
      </NativeSelect>
    </label>
    <Text as="p" variant="body-sm" tone="secondary"
      data-vf-docs-theme-property-source={reviewedProperties ? 'catalog' : 'legacy'}>
      {reviewedProperties ? 'Shared property catalog · reviewed styling roles for this component.' : 'Existing token groups · catalog review pending.'}
    </Text>
    <Text as="p" variant="body-sm" tone="secondary">
      {sharedComponentToken ? 'Shared token · changing this can affect other components.' : 'Component token · applies to this component family.'}
    </Text>
    <Text as="p" variant="body-sm">
      {(componentOverride === undefined ? 'Inherited' : 'Theme override') + ' · ' + (componentCurrent ?? 'Component CSS fallback')}
    </Text>
    <label className="vf-docs-studio-field">
      <Text as="span">Component property value</Text>
      <Input aria-label="Component property value" value={componentValue} placeholder={permittedHint(componentEntry)}
        aria-invalid={!!componentValue && !permittedValue(componentEntry, componentValue)}
        onChange={e => setComponentValue(e.target.value)} />
    </label>
    <Text as="p" variant="body-sm" tone="secondary">{permittedHint(componentEntry)}</Text>
    <div className="vf-docs-studio-inline-actions">
      <Button type="button" disabled={!permittedValue(componentEntry, componentValue)}
        onClick={() => { setOverride(selectedComponentToken, componentValue); setComponentValue(''); setStatus('Component theme property updated'); }}>
        Apply property
      </Button>
      <Button type="button" variant="secondary" disabled={componentOverride === undefined}
        onClick={() => setOverride(selectedComponentToken, undefined)}>
        Restore property
      </Button>
    </div>
  </Flow>;
  const editRole = (color: string) => {
    if (validHex(color)) setOverride(key, color);
    setStatus(friendly(role) + ' overridden for ' + appearance);
  };
  const restoreRole = () => {
    setOverride(key, undefined);
    setStatus(friendly(role) + ' restored for ' + appearance);
  };
  const reset = () => {
    edit(() => defaultDraft());
    setAppearance('light'); setRole('accent'); setGroup('All'); setQuery('');
    setChangedOnly(false); setCategory('colors'); setScene('context'); setComponent('Button'); setComponentToken('control-height-md'); setComponentQuery(''); setComponentValue(''); setFormat('function'); setFoundationValue(''); setImportError('');
    setExportStatus(''); setStatus('Theme Studio restored to defaults; Undo restores your draft');
  };
  const importDraft = (text: string) => {
    try {
      const next = parseDraft(text, catalog);
      edit(() => next); setImportError(''); setImportText('');
      setStatus('Theme imported. Undo restores the previous draft.');
    } catch (error) { setImportError(errorText(error)); }
  };
  const saveDraft = () => {
    try { storeTheme(window.localStorage, draft); setSaved(savedThemes(window.localStorage)); setSavedName(draft.name); setStatus('Draft saved on this browser'); }
    catch (error) { setStatus('Draft could not be saved: ' + errorText(error)); }
  };
  const loadDraft = () => {
    try {
      const next = saved.find(item => item.name === savedName) ?? savedTheme(window.localStorage);
      if (!next) { setStatus('No local draft saved'); return; }
      importDraft(serializeDraft(next, catalog));
    } catch (error) { setImportError(errorText(error)); }
  };
  const formatLabel = { function: 'TypeScript', css: 'CSS', json: 'JSON', schema: 'JSON Schema', ai: 'AI prompt' }[format];
  const copy = async () => {
    if (!valid) return;
    try {
      await navigator.clipboard.writeText(source);
      setExportStatus(formatLabel + ' copied');
    } catch { setExportStatus('Clipboard unavailable; copy from the code block manually'); }
  };
  const download = () => {
    if (!valid) return;
    const isJson = format === 'json' || format === 'schema';
    const suffix = { function: '-theme.ts', css: '-themes.css', json: '-theme.json', schema: '-schema.json', ai: '-prompt.txt' }[format];
    downloadText(source, name + suffix, isJson ? 'application/json' : 'text/plain;charset=utf-8');
    setExportStatus('Download requested');
  };
  return <article className="vf-docs-article vf-docs-theme-studio vf-docs-theme-builder" data-vf-docs-theme-builder="">
    <header className="vf-docs-studio-heading">
      <Text as="p" className="vf-docs-eyebrow">Customization / Theme creation</Text>
      <Text as="h1" variant="heading-lg">Theme Studio</Text>
      <Text as="p" variant="body-lg">
        Start with a palette, customize your design, preview real components, and export a reusable light and dark theme.
      </Text>
      <nav aria-label="Theme Studio sections" className="vf-docs-studio-jump">
        {[['vf-builder-design', 'Design'], ['vf-builder-roles', 'Tokens'],
          ['vf-builder-preview', 'Preview'], ['vf-builder-export', 'Export']].map(([id, label]) =>
          <Link key={id} href={'#' + id} {...(id === 'vf-builder-roles' ? { onClick: () => setAdvanced(true) } : {})}>{label}</Link>)}
      </nav>
    </header>
    <div className="vf-docs-studio-bar">
      <div className="vf-docs-studio-bar-group">
        <Text as="strong" variant="label-md">Build your theme</Text>
        <Text as="span" className="vf-docs-studio-bar-description">
          {overrideCount + ' token override' + (overrideCount === 1 ? '' : 's') +
          ' · light and dark stylesheets'}
        </Text>
      </div>
      <div className="vf-docs-studio-inline-actions">
        <Button type="button" size="sm" variant="secondary" disabled={!history.past.length}
          onClick={() => { dispatch({ type: 'undo' }); setStatus('Previous edit restored'); }}>
          Undo
        </Button>
        <Button type="button" size="sm" variant="secondary" disabled={!history.future.length}
          onClick={() => { dispatch({ type: 'redo' }); setStatus('Edit reapplied'); }}>
          Redo
        </Button>
        <Button type="button" size="sm" variant="secondary" disabled={!valid || name.length > 75}
          onClick={() => { const copy = { ...draft, name: name + '-copy' }; edit(() => copy); try { storeTheme(window.localStorage, draft); storeTheme(window.localStorage, copy); setSaved(savedThemes(window.localStorage)); setSavedName(copy.name); setStatus('Theme duplicated and saved'); } catch { setStatus('Theme duplicated in this workspace; local storage unavailable'); } }}>
          Duplicate
        </Button>
        <Button type="button" size="sm" variant="secondary" onClick={reset} data-vf-docs-builder-reset="">Reset theme</Button>
      </div>
    </div>
    <Segment label="Customization mode" value={advanced ? 'advanced' : 'simple'}
      onChange={next => setAdvanced(next === 'advanced')}
      items={[['simple', 'Simple'], ['advanced', 'Advanced']]} testId="studio-mode" />
    <Segment label="Builder editing appearance" value={appearance} testId="builder-appearance"
      onChange={setAppearance} items={[['light','Light'],['dark','Dark']]} />
    <nav className="vf-docs-studio-categories" aria-label="Customize theme">
      {categories.map(([id, label]) => <ToggleButton key={id} type="button" pressed={category === id} onClick={() => chooseCategory(id)}>{label}</ToggleButton>)}
    </nav>
    <div className="vf-docs-builder-workspace" data-advanced={advanced ? 'true' : 'false'}>
      <section className="vf-docs-studio-section" id="vf-builder-design" aria-labelledby="vf-builder-design-title">
        <Text as="h2" variant="heading-md" id="vf-builder-design-title">
          {'Customize · ' + (categories.find(([id]) => id === category)?.[1] ?? category)}
        </Text>
        <label className="vf-docs-studio-field" htmlFor="vf-builder-name">
          <Text as="span">Theme name</Text>
          <Input id="vf-builder-name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!valid}
            aria-describedby={valid ? undefined : 'vf-builder-name-error'} data-vf-docs-builder-name="" />
        </label>
        {!valid ? <Text as="p" id="vf-builder-name-error" role="alert">
          Use a lowercase slug starting with a letter; light, dark and system are reserved.
        </Text> : null}
        {category === 'colors' ? <Flow gap="sm">
          <label className="vf-docs-studio-field" htmlFor="vf-builder-palette">
            <Text as="span">Palette family</Text>
            <NativeSelect id="vf-builder-palette" value={palette} data-vf-docs-builder-palette=""
              onChange={(e) => {
              setPalette(e.target.value); setStatus('Palette family updated');
            }}>
              {presets.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </NativeSelect>
          </label>
          <div className="vf-docs-builder-palette-preview" aria-label="Palette shade preview">
            {Object.entries(shades).map(([level, color]) =>
            <span key={level} title={level + ' · ' + color} aria-hidden="true" style={{ backgroundColor: color }} />)}
          </div>
          <label className="vf-docs-studio-field" htmlFor="vf-builder-shade">
            <Text as="span">Primary shade</Text>
            <NativeSelect id="vf-builder-shade" value={shade} onChange={(e) => setShade(e.target.value)}>
              {Object.keys(shades).map((v) => <option key={v} value={v}>{v}</option>)}
            </NativeSelect>
          </label>
          <Picker value={shadeColor}
            onValueChange={(color) => {
          if (validHex(color)) edit(previous => ({ ...previous, paletteOverrides: { ...previous.paletteOverrides, [shade]: color } })); setStatus('Shade updated');
        }}
            label="Builder shade hex" testId="builder-shade" />
        </Flow> : null}
        {category === 'typography' ? <Flow gap="sm">
          {simpleChoice('font-family-sans', 'Interface font', [['system-ui, sans-serif','System sans'],['Arial, sans-serif','Arial'],['Georgia, serif','Georgia']])}
          {simpleChoice('font-size-md', 'Base text size', [['0.875rem','Small'],['1rem','Standard'],['1.125rem','Large']])}
          {simpleChoice('font-size-3xl', 'Large heading size', [['1.75rem','Compact'],['2.25rem','Standard'],['2.75rem','Large']])}
          {simpleChoice('control-font-family', 'Control font', [['system-ui, sans-serif','System sans'],['Arial, sans-serif','Arial'],['Georgia, serif','Georgia']])}
          {simpleChoice('control-font-size', 'Control text size', [['0.875rem','Small'],['0.9375rem','Standard'],['1.125rem','Large']])}
          {simpleChoice('control-font-weight', 'Control text weight', [['400','Regular'],['500','Medium'],['600','Semibold'],['700','Bold']])}
        </Flow> : null}
        {category === 'spacing' ? <Flow gap="sm">
          {simpleChoice('space-sm', 'Small spacing', [['0.25rem','Tight'],['0.5rem','Standard'],['0.75rem','Relaxed']])}
          {simpleChoice('space-md', 'Base spacing', [['0.75rem','Tight'],['1rem','Standard'],['1.25rem','Relaxed']])}
          {simpleChoice('space-lg', 'Large spacing', [['1rem','Tight'],['1.5rem','Standard'],['2rem','Relaxed']])}
        </Flow> : null}
        {category === 'sizing' ? <Flow gap="sm">
          {simpleChoice('control-height-sm', 'Small control height', [['1.75rem','Compact'],['2rem','Standard'],['2.5rem','Large']])}
          {simpleChoice('control-height-md', 'Medium control height', [['2rem','Small'],['2.5rem','Standard'],['3rem','Large']])}
          {simpleChoice('control-height-lg', 'Large control height', [['2.5rem','Compact'],['3rem','Standard'],['3.5rem','Large']])}
          <Text as="p" variant="body-sm">Density is a preview setting, not a saved theme property.</Text>
        </Flow> : null}
        {category === 'shape' ? <Flow gap="sm">
          <label className="vf-docs-studio-field-label" htmlFor="vf-builder-radius">{'Surface radius · ' + radius + 'px'}</label>
          <Slider id="vf-builder-radius" min={0} max={24} step={2} value={radius}
            onChange={(e) => setRadius(Number(e.target.value))} />
          {simpleChoice('control-radius', 'Control radius', [['0','Square'],['4px','Subtle'],['8px','Rounded'],['16px','Soft']])}
          <Text as="p" variant="body-sm">
            The shared radius recipe applies to both appearances unless explicitly overridden. Borders use semantic colors in Advanced mode.
          </Text>
        </Flow> : null}
        {category === 'elevation' ? <Flow gap="sm">
          {simpleChoice('shadow-md', 'Surface elevation', [['none','Flat'],['0 4px 12px #0000001f','Subtle'],['0 12px 24px #00000033','Elevated']])}
          {simpleChoice('shadow-lg', 'Large surface elevation', [['none','Flat'],['0 12px 24px #00000033','Subtle'],['0 24px 48px #00000044','Elevated']])}
        </Flow> : null}
        {category === 'motion' ? <Flow gap="sm">
          {simpleChoice('control-motion-duration', 'Control transitions', [['0ms','None'],['120ms','Quick'],['240ms','Relaxed']])}
          {simpleChoice('motion-duration-loading-spin', 'Spinner duration', [['350ms','Quick'],['700ms','Standard'],['1400ms','Slow']])}
          <Text as="p" variant="body-sm">System reduced-motion preferences continue to take precedence.</Text>
        </Flow> : null}
        {category === 'components' ? componentEditor() : null}
        <Text as="p" variant="body-sm" tone="secondary">
          {'Editing ' + appearance + ' appearance. Preview controls do not change theme identity.'}
        </Text>
      </section>
      <section className="vf-docs-studio-section" id="vf-builder-roles" hidden={!advanced}
        aria-labelledby="vf-builder-roles-title">
        <Text as="h2" variant="heading-md" id="vf-builder-roles-title">2 · Semantic token editor</Text>
        <Text as="p">
          Switch appearances and change only the React color roles your brand needs. CSS output is available separately for portable delivery.
        </Text>
        <div className="vf-docs-builder-filter-row">
          <label className="vf-docs-studio-field" htmlFor="vf-builder-filter">
            <Text as="span">Search tokens</Text>
            <Input type="search" id="vf-builder-filter" value={query} onChange={(e) => setQuery(e.target.value)}
              data-vf-docs-builder-filter="" />
          </label>
          <label className="vf-docs-studio-field" htmlFor="vf-builder-group">
            <Text as="span">Category</Text>
            <NativeSelect id="vf-builder-group" value={group} onChange={(e) => setGroup(e.target.value)}>
              {groups.map((g) => <option key={g} value={g}>{g}</option>)}
            </NativeSelect>
          </label>
        </div>
        <label className="vf-docs-studio-check">
          <Checkbox checked={changedOnly} onChange={(e) => setChangedOnly(e.target.checked)}
            data-vf-docs-builder-changed-only="" />
          <Text as="span">Only changed roles</Text>
        </label>
        <div className="vf-docs-builder-role-workspace">
          <TokenList roles={visible} selected={role} onSelect={setRole} theme={current} />
          <div className="vf-docs-builder-role-detail" data-vf-docs-builder-role-detail="">
            <Text as="h3" variant="heading-sm">{friendly(role)}</Text>
            <Code>{'colors.' + role}</Code>
            <Picker value={value} onValueChange={editRole} label="Builder role hex" testId="builder-role" />
            <Text as="p">
              {overridden ? 'Custom override for ' + appearance :
              'Using generated ' + appearance + ' color'}
            </Text>
            <Button type="button" size="sm" variant="secondary" onClick={restoreRole} disabled={!overridden}
              data-vf-docs-builder-restore-role="">
              Restore role
            </Button>
          </div>
        </div>
        <Text as="h3" variant="heading-sm">Foundation and component tokens</Text>
        <label className="vf-docs-studio-field">
          <Text as="span">Search foundation and component tokens</Text>
          <Input type="search" value={foundationQuery} onChange={e => setFoundationQuery(e.target.value)} />
        </label>
        <label className="vf-docs-studio-field">
          <Text as="span">Token group</Text>
          <NativeSelect aria-label="Token group" value={foundationCategory}
            onChange={e => setFoundationCategory(e.target.value)}>
            <option value="all">All groups</option>
            {[...new Set(foundationEntries.map(([, entry]) => entry.group))].map(group => <option key={group} value={group}>{friendly(group)}</option>)}
          </NativeSelect>
        </label>
        <label className="vf-docs-studio-field">
          <Text as="span">Token</Text>
          <NativeSelect aria-label="Token" value={foundationId}
            onChange={e => { setFoundationId(e.target.value); setFoundationValue(''); }}>
            {foundationOptions.map(([id, entry]) => <option key={id} value={id}>{entry.description}</option>)}
          </NativeSelect>
        </label>
        <Text as="p">{foundFoundation.description + '. Current value: ' + (currentFoundation ?? 'Inherited CSS default')}</Text>
        <label className="vf-docs-studio-field">
          <Text as="span">New token value</Text>
          <Input value={foundationValue} placeholder={permittedHint(foundFoundation)}
            onChange={e => setFoundationValue(e.target.value)}
            aria-invalid={!!foundationValue && !permittedValue(foundFoundation, foundationValue)} />
        </label>
        <Text as="p" variant="body-sm">{permittedHint(foundFoundation)}</Text>
        <div className="vf-docs-studio-inline-actions">
          <Button type="button" disabled={!permittedValue(foundFoundation, foundationValue)}
            onClick={() => { setOverride(foundationId, foundationValue.trim()); setFoundationValue(''); setStatus('Token updated'); }}>
            Apply token
          </Button>
          <Button type="button" variant="secondary" disabled={existingFoundation === undefined}
            onClick={() => setOverride(foundationId, undefined)}>
            Restore token
          </Button>
        </div>
      </section>
      <section className="vf-docs-studio-section" id="vf-builder-preview" aria-labelledby="vf-builder-preview-title">
        <div className="vf-docs-studio-panel-head">
          <div>
            <Text as="h2" variant="heading-md" id="vf-builder-preview-title">3 · Live preview</Text>
            <Text as="p">
              {scene === 'context' ? 'Relevant components for ' + (categories.find(([id]) => id === category)?.[1] ?? category) + '. Changes appear here immediately.' : 'Full application scene. Preview settings are not saved in your theme.'}
            </Text>
          </div>
          <Segment label="Builder preview scene" value={scene} onChange={setScene} testId="builder-preview"
            items={[['context', 'Contextual'], ['dashboard', 'Dashboard'], ['form', 'Form'], ['feedback', 'Feedback']]} />
        </div>
        <Segment label="Preview appearance" value={previewAppearance} onChange={setPreviewAppearance}
          items={[['compare','Compare'],['light','Light'],['dark','Dark']]} testId="preview-appearance" />
        <Segment label="Preview direction" value={direction} onChange={setDirection}
          items={[['ltr','LTR'],['rtl','RTL']]} testId="preview-direction" />
        <Segment label="Preview density" value={density} onChange={setDensity}
          items={[['comfortable','Comfortable'],['compact','Compact']]} testId="preview-density" />
        <Segment label="Preview viewport" value={viewport} onChange={setViewport}
          items={[['auto','Flexible'],['mobile','320px']]} testId="preview-viewport" />
        <div className="vf-docs-studio-scene-grid vf-docs-builder-preview-grid"
          data-preview-appearance={previewAppearance}>
          {modes.filter(mode => previewAppearance === 'compare' || mode === previewAppearance).map(mode => <PreviewScene key={mode} theme={definitions[mode].theme} view={scene === 'context' ? category : scene}
            component={component} direction={direction} density={density} viewport={viewport} />)}
        </div>
        <div className="vf-docs-builder-contrasts">
          <AccentContrast theme={definitions.light.theme} />
          <AccentContrast theme={definitions.dark.theme} />
        </div>
      </section>
    </div>
    <Text as="p" role="status" aria-live="polite" data-vf-docs-builder-notice="">{status}</Text>
    <section className="vf-docs-studio-section" id="vf-builder-export" aria-labelledby="vf-builder-export-title">
      <div className="vf-docs-studio-panel-head">
        <div>
          <Text as="h2" variant="heading-md" id="vf-builder-export-title">4 · Export your theme</Text>
          <Text as="p">Copy typed React code, portable CSS, a versioned draft, the schema or an AI customization prompt.</Text>
        </div>
        <Segment label="Builder export format" value={format}
          onChange={(next) => {
          setFormat(next); setExportStatus('');
        }}
          testId="builder-export"
          items={[['function', 'TypeScript'], ['css', 'CSS'], ['json','JSON'], ['schema','Schema'], ['ai','AI prompt']]} />
      </div>
      <div className="vf-docs-customization-code">
        <CodeBlock tabIndex={0} data-vf-docs-builder-code={format}>{source}</CodeBlock>
      </div>
      <div className="vf-docs-studio-inline-actions">
        <Button type="button" variant="primary" onClick={copy} disabled={!valid} data-vf-docs-builder-copy="">{'Copy ' + formatLabel}</Button>
        <Button type="button" variant="secondary" onClick={download} disabled={!valid} data-vf-docs-builder-download="">
          {'Download ' + formatLabel}
        </Button>
      </div>
      <Text as="p" role="status" aria-live="polite" data-vf-docs-builder-export-status="">{exportStatus}</Text>
      <Text as="p">
        {'React: use createTheme and renderThemeCss, then select the theme with ThemeScope. Native Web: load generated CSS after canonical Web styles and apply data-vf-theme to a scope. Angular, Vue and Elements use the same inherited CSS contract where supported; no separate typed authoring API is claimed. ' +
        'Theme authoring does not guarantee accessibility; review interaction states and contrast.'}
      </Text>
    </section>
    <section className="vf-docs-studio-section" aria-labelledby="vf-studio-import">
      <Text as="h2" id="vf-studio-import" variant="heading-md">Import and reuse</Text>
      <Text as="p">
        Paste a Theme Studio v1 JSON draft. Import validates the version, known token identities and safe values before replacing your current work. Preview preferences are not exported.
      </Text>
      <label className="vf-docs-studio-field">
        <Text as="span">Theme JSON</Text>
        <Textarea value={importText} onChange={e => setImportText(e.target.value)} rows={5} aria-invalid={!!importError} />
      </label>
      <label className="vf-docs-studio-field">
        <Text as="span">Or import a JSON file</Text>
        <FileInput accept=".json,application/json"
          onChange={async e => { const file = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (!file) return; try { if (file.size > 100000) throw new Error('Theme file exceeds 100 KB'); importDraft(await file.text()); } catch (error) { setImportError(errorText(error)); } }} />
      </label>
      {importError ? <Text as="p" role="alert">{importError}</Text> : null}
      {saved.length ? <label className="vf-docs-studio-field">
        <Text as="span">Saved themes</Text>
        <NativeSelect aria-label="Saved themes" value={savedName} onChange={e => setSavedName(e.target.value)}>
          <option value="">Most recent</option>
          {saved.map(item => <option key={item.name} value={item.name}>{item.name}</option>)}
        </NativeSelect>
      </label> : null}
      <div className="vf-docs-studio-inline-actions">
        <Button type="button" disabled={!importText.trim()} onClick={() => importDraft(importText)}>Import JSON</Button>
        <Button type="button" variant="secondary" disabled={!valid} onClick={saveDraft}>Save local draft</Button>
        <Button type="button" variant="secondary" onClick={loadDraft}>Load local draft</Button>
      </div>
    </section>
    <footer className="vf-docs-studio-footer">
      <Link href={links.themes}>Theming</Link>
      <Link href={links.tokens}>Design tokens</Link>
    </footer>
  </article>;
}
