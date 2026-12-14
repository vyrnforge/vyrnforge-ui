import { ToggleButton } from '@vyrnforge/react/toggle-button';
import { Code, CodeBlock } from '@vyrnforge/react/code';
import { Link } from '@vyrnforge/react/link';
import { createElement as h, useEffect, useReducer, useState } from 'react';
import { renderThemeCss, colors } from '@vyrnforge/react';
import { catalog, themeableColorRoles, foundationEntries, tokenId, friendly, themeDefinitions, themeValue, contrast, effectiveTokenValue, savedTheme, savedThemes, storeTheme } from './src/react/features/theme-studio/theme-authoring.ts';
import { Textarea } from '@vyrnforge/react/textarea';
import { Button } from '@vyrnforge/react/button';
import { Input } from '@vyrnforge/react/input';
import { Checkbox } from '@vyrnforge/react/checkbox';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { Slider } from '@vyrnforge/react/slider';
import { Text } from '@vyrnforge/react/text';
import { Flow } from '@vyrnforge/react/layout';
import { Segment, Picker } from './src/react/features/theme-studio/ThemeStudioControls.tsx';
import { PreviewScene } from './src/react/features/theme-studio/ThemeStudioPreview.tsx';
import { presets, modes, defaultDraft, validSlug, validHex, permittedValue, permittedHint, historyReducer, importLegacyDraft, parseDraft, serializeDraft, draftSchema } from './src/shared/theme-studio/draft-model.ts';

const categories = [['colors','Colors'],['typography','Typography'],['spacing','Spacing'],['sizing','Sizing & density'],['shape','Shape & borders'],['elevation','Elevation'],['motion','Motion'],['components','Components']];
const componentGroups = { SideNav: ['navigation'], FAB: ['fab','control','radius','fontSize','fontWeight','shadow','motion','space'], Button: ['control','radius','fontWeight','fontSize','motion'], Checkbox: ['space','motion'], Radio: ['space','motion'], Switch: ['switch','control','motion','space'], Input: ['input','editor','control'], Textarea: ['textarea','editor','control'], TextField: ['textField','editor','control'], NumberField: ['textField','editor','control'], NativeSelect: ['editor','control'], Select: ['editor','textField','control','space'], Autocomplete: ['editor','textField','input','control','space','loading','motion','shadow'], Slider: ['slider','control'], Rating: ['rating'], Tooltip: ['tooltip','shadow'], Progress: ['progress'], Skeleton: ['skeleton'], Loading: ['loading','motion'] };
const groups = ['All', 'Accent', 'Surfaces', 'Text', 'Borders', 'Feedback', 'Danger', 'Focus', 'Disabled'];
const groupFor = (role) => (role.startsWith('accent') || role === 'onAccent') ? 'Accent' :
  role.startsWith('surface') ? 'Surfaces' : ['text', 'muted', 'subtle'].includes(role) ? 'Text' :
  role.startsWith('border') ? 'Borders' : role.startsWith('danger') ? 'Danger' :
  /^(success|warning|info)/.test(role) ? 'Feedback' :
  role.startsWith('focus') ? 'Focus' : 'Disabled';
function TokenList({ roles, selected, onSelect, theme }) {
  return h('div', { className: 'vf-docs-builder-role-list', 'data-vf-docs-builder-roles': '',
    'aria-label': 'Semantic color roles' },
    roles.length ? roles.map((role) => h(ToggleButton, {
      type: 'button', key: role, className: 'vf-docs-studio-token',
      pressed: selected === role, onClick: () => onSelect(role),
    },
    h('span', { className: 'vf-docs-studio-token-swatch',
      style: { backgroundColor: themeValue(theme, role) },
      'aria-hidden': 'true' }),
    h(Text, { as: 'span' }, h(Text, { as: 'strong', variant: 'label-md' }, friendly(role)),
      h(Code, null, themeValue(theme, role))))) :
      h(Text, { as: 'p', className: 'vf-docs-builder-empty' }, 'No matching tokens. Clear a filter to see more.'));
}
function AccentContrast({ theme }) {
  const foreground = themeValue(theme, 'onAccent');
  const background = themeValue(theme, 'accent');
  const ratio = contrast(foreground, background);
  return h('div', { className: 'vf-docs-studio-contrast',
    'data-vf-docs-builder-contrast': theme.appearance },
    h('span', { className: 'vf-docs-studio-contrast-dot',
      style: { backgroundColor: background }, 'aria-hidden': 'true' }),
    h('div', null, h(Text, { as: 'strong', variant: 'label-md' }, theme.appearance + ' accent · ' + ratio.toFixed(2) + ':1'),
      h(Text, { as: 'p' }, ratio >= 4.5 ? 'Accent meets 4.5:1 for normal text' :
        'Accent below 4.5:1 for normal text'),
      ...[['Text on surface','text','surface'],['Muted text on surface','muted','surface'],['Focus on surface','focus','surface'],['Accent hover','onAccent','accentHover'],['Accent pressed','onAccent','accentPressed']].map(([label,fg,bg]) => { const threshold = fg === 'focus' ? 3 : 4.5; const value = contrast(themeValue(theme,fg),themeValue(theme,bg)); return h(Text,{key:label,as:'p',variant:'body-sm'},label + ': ' + value.toFixed(2) + ':1 · ' + (value >= threshold ? 'Pass' : 'Review')); })),
    h(Text, { as: 'span', className: 'vf-docs-studio-contrast-state' }, ratio >= 4.5 ? 'Pass' : 'Review'));
}
export function ThemeBuilder({ links }) {
  const [history, dispatch] = useReducer(historyReducer, null, () => ({ past: [], present: defaultDraft(), future: [] }));
  const draft = history.present;
  const edit = update => dispatch({ type: 'edit', update });
  const [appearance, setAppearance] = useState('light');
  const [advanced, setAdvanced] = useState(false);
  const [direction, setDirection] = useState('ltr');
  const [previewAppearance, setPreviewAppearance] = useState('compare');
  const [density, setDensity] = useState('comfortable');
  const [viewport, setViewport] = useState('auto');
  const [foundationQuery, setFoundationQuery] = useState('');
  const [foundationId, setFoundationId] = useState(foundationEntries[0][0]);
  const [foundationValue, setFoundationValue] = useState('');
  const [foundationCategory, setFoundationCategory] = useState('all');
  const [saved, setSaved] = useState([]);
  const [savedName, setSavedName] = useState('');
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');
  const [role, setRole] = useState('accent');
  const [group, setGroup] = useState('All');
  const [query, setQuery] = useState('');
  const [changedOnly, setChangedOnly] = useState(false);
  const [category, setCategory] = useState('colors');
  const [component, setComponent] = useState('Button');
  const [componentQuery, setComponentQuery] = useState('');
  const [componentToken, setComponentToken] = useState('control-height-md');
  const [componentValue, setComponentValue] = useState('');
  const [scene, setScene] = useState('context');
  const [format, setFormat] = useState('function');
  const [status, setStatus] = useState('');
  const [exportStatus, setExportStatus] = useState('');
  const { name, preset: palette, radius, paletteOverrides: custom } = draft;
  const shade = draft.shades[appearance];
  const setName = value => edit(previous => ({ ...previous, name: value }));
  const setPalette = value => edit(previous => ({ ...previous, preset: value, paletteOverrides: {} }));
  const setShade = value => edit(previous => ({ ...previous, shades: { ...previous.shades, [appearance]: value } }));
  const setRadius = value => edit(previous => ({ ...previous, radius: value }));
  const setOverride = (id, value) => edit(previous => {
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
  const shades = { ...preset.shades, ...custom };
  const definitions = themeDefinitions(draft);
  const current = definitions[appearance].theme;
  const key = tokenId(colors[role]);
  const overridden = Object.hasOwn(draft.overrides[appearance], key);
  const value = themeValue(current, role);
  const foundFoundation = catalog[foundationId];
  const shownFoundation = foundationEntries.filter(([id, entry]) =>
    (foundationCategory === 'all' || entry.group === foundationCategory) &&
    (!changedOnly || Object.hasOwn(draft.overrides[appearance], id)) &&
    (id + ' ' + entry.description).toLowerCase().includes(foundationQuery.trim().toLowerCase()));
  const existingFoundation = draft.overrides[appearance][foundationId];
  const currentFoundation = effectiveTokenValue(current, foundationId);
  // Preview names are presentation labels, not Product Graph identities.
  // FAB is a Button-family presentation with distinct styling; do not apply
  // ordinary Button roles to it. Autocomplete belongs to the Combobox owner.
  const ownerId = component === 'FAB' ? null : component === 'Autocomplete' ? 'combobox' :
    component.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
  const reviewedProperties = ownerId ? links.themePropertyContracts?.[ownerId] : undefined;
  const componentEntries = reviewedProperties ? reviewedProperties.tokens.map(({name}) => {
    const id = name.slice('--vf-'.length);
    if (!Object.hasOwn(catalog, id)) throw new Error('Unknown admitted theme token: ' + name);
    return [id, catalog[id]];
  }) : foundationEntries.filter(([id, entry]) => {
    if (!componentGroups[component].includes(entry.group)) return false;
    if (component === 'Checkbox' || component === 'Radio') return ['space-xs','space-lg','control-motion-duration','motion-easing-standard'].includes(id);
    if (component === 'FAB' && entry.group === 'control') return !id.startsWith('control-height-');
    if (component === 'Tooltip' && entry.group === 'shadow') return id === 'shadow-sm';
    if (component === 'Switch' && entry.group === 'control') return ['control-height-sm','control-height-md','control-height-lg','control-radius'].includes(id);
    if (component === 'Slider' && entry.group === 'control') return ['control-height-sm','control-height-md','control-height-lg','control-font-family'].includes(id);
    return true;
  });
  const [selectedComponentToken, componentEntry] = componentEntries.find(([id]) => id === componentToken) ?? componentEntries[0];
  const componentCurrent = effectiveTokenValue(current, selectedComponentToken);
  const componentOverride = draft.overrides[appearance][selectedComponentToken];
  const sharedComponentToken = componentEntry.color || ['control','radius','fontWeight','fontSize','fontFamily','lineHeight','motion','shadow','editor','space'].includes(componentEntry.group);
  const componentTokenLabel = entry => entry.color ? friendly(entry.role) : friendly(entry.group) + ' / ' + friendly(entry.key);
  const componentOptions = reviewedProperties ? [...new Set(reviewedProperties.tokens.map(item => item.category))].map(category =>
    h('optgroup', { key: category, label: category[0].toUpperCase() + category.slice(1) },
      ...reviewedProperties.tokens.filter(item => item.category === category).map(item => {
        const id = item.name.slice('--vf-'.length);
        return h('option', { key: id, value: id }, componentTokenLabel(catalog[id]));
      }))) : componentEntries.map(([id, entry]) => h('option', { key: id, value: id }, componentTokenLabel(entry)));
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
  const simpleChoice = (id, label, choices) => {
    const selected = draft.overrides[appearance][id] ?? '';
    const effective = effectiveTokenValue(current, id);
    const inherited = !selected ? effective : effectiveTokenValue(themeDefinitions({ ...draft, overrides: { ...draft.overrides,
      [appearance]: Object.fromEntries(Object.entries(draft.overrides[appearance]).filter(([key]) => key !== id)) } })[appearance].theme, id);
    return h('div', { key: id, className: 'vf-docs-studio-setting' },
      h('label', { className: 'vf-docs-studio-field' }, h(Text, { as: 'span' }, label),
        h(NativeSelect, { 'aria-label': label, value: !selected || choices.some(([value]) => value === selected) ? selected : 'custom', onChange: e => setOverride(id, e.target.value || undefined) },
          h('option', { value: '' }, 'Inherited · ' + (choices.find(([value]) => value === inherited)?.[1] ?? inherited ?? 'CSS fallback')),
          ...choices.map(([value, title]) => h('option', { key: value, value }, title + ' · ' + value)),
          selected && !choices.some(([value]) => value === selected) ? h('option', { value: 'custom', disabled: true }, 'Custom · ' + selected) : null)),
      h(Text, { as: 'p', variant: 'body-sm', tone: 'secondary' }, (selected ? 'Theme override' : 'Inherited') + ' · ' + (effective ?? 'Component CSS fallback')));
  };
  const chooseCategory = next => { setCategory(next); setScene('context'); };
  const componentEditor = () => h(Flow, { gap: 'sm' },
    h('label', { className: 'vf-docs-studio-field' }, h(Text, { as: 'span' }, 'Find component'),
      h(Input, { type: 'search', 'aria-label': 'Find component', value: componentQuery, onChange: e => setComponentQuery(e.target.value) })),
    h('label', { className: 'vf-docs-studio-field' }, h(Text, { as: 'span' }, 'Component'),
      h(NativeSelect, { 'aria-label': 'Component', value: component, onChange: e => { setComponent(e.target.value); setComponentToken(''); setComponentValue(''); setScene('context'); } },
        ...Object.keys(componentGroups).filter(name => name === component || name.toLowerCase().includes(componentQuery.trim().toLowerCase())).map(name => h('option', { key: name, value: name }, name)))),
    h('label', { className: 'vf-docs-studio-field' }, h(Text, { as: 'span' }, 'Component theme property'),
      h(NativeSelect, { 'aria-label': 'Component theme property', value: selectedComponentToken, onChange: e => { setComponentToken(e.target.value); setComponentValue(''); } },
        ...componentOptions)),
    h(Text, { as: 'p', variant: 'body-sm', tone: 'secondary', 'data-vf-docs-theme-property-source': reviewedProperties ? 'catalog' : 'legacy' }, reviewedProperties ? 'Shared property catalog · reviewed styling roles for this component.' : 'Existing token groups · catalog review pending.'),
    h(Text, { as: 'p', variant: 'body-sm', tone: 'secondary' }, sharedComponentToken ? 'Shared token · changing this can affect other components.' : 'Component token · applies to this component family.'),
    h(Text, { as: 'p', variant: 'body-sm' }, (componentOverride === undefined ? 'Inherited' : 'Theme override') + ' · ' + (componentCurrent ?? 'Component CSS fallback')),
    h('label', { className: 'vf-docs-studio-field' }, h(Text, { as: 'span' }, 'Component property value'),
      h(Input, { 'aria-label': 'Component property value', value: componentValue, placeholder: permittedHint(componentEntry), 'aria-invalid': !!componentValue && !permittedValue(componentEntry, componentValue), onChange: e => setComponentValue(e.target.value) })),
    h(Text, { as: 'p', variant: 'body-sm', tone: 'secondary' }, permittedHint(componentEntry)),
    h('div', { className: 'vf-docs-studio-inline-actions' },
      h(Button, { type: 'button', disabled: !permittedValue(componentEntry, componentValue), onClick: () => { setOverride(selectedComponentToken, componentValue); setComponentValue(''); setStatus('Component theme property updated'); } }, 'Apply property'),
      h(Button, { type: 'button', variant: 'secondary', disabled: componentOverride === undefined, onClick: () => setOverride(selectedComponentToken, undefined) }, 'Restore property')));
  const editRole = color => {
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
  const importDraft = text => {
    try {
      const next = parseDraft(text, catalog);
      edit(() => next); setImportError(''); setImportText('');
      setStatus('Theme imported. Undo restores the previous draft.');
    } catch (error) { setImportError(error.message); }
  };
  const saveDraft = () => {
    try { storeTheme(window.localStorage, draft); setSaved(savedThemes(window.localStorage)); setSavedName(draft.name); setStatus('Draft saved on this browser'); }
    catch (error) { setStatus('Draft could not be saved: ' + error.message); }
  };
  const loadDraft = () => {
    try {
      const next = saved.find(item => item.name === savedName) ?? savedTheme(window.localStorage);
      if (!next) { setStatus('No local draft saved'); return; }
      importDraft(serializeDraft(next, catalog));
    } catch (error) { setImportError(error.message); }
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
    const url = URL.createObjectURL(new Blob([source], { type: isJson ? 'application/json' : 'text/plain;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = name + suffix;
    document.body.append(a); a.click(); a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    setExportStatus('Download requested');
  };
  return h('article', { className: 'vf-docs-article vf-docs-theme-studio vf-docs-theme-builder',
    'data-vf-docs-theme-builder': '' },
    h('header', { className: 'vf-docs-studio-heading' },
      h(Text, { as: 'p', className: 'vf-docs-eyebrow' }, 'Customization / Theme creation'),
      h(Text, { as: 'h1', variant: 'heading-lg' }, 'Theme Studio'),
      h(Text, { as: 'p', variant: 'body-lg' },
        'Start with a palette, customize your design, preview real components, and export a reusable light and dark theme.'),
      h('nav', { 'aria-label': 'Theme Studio sections', className: 'vf-docs-studio-jump' },
        ...[['vf-builder-design', 'Design'], ['vf-builder-roles', 'Tokens'],
          ['vf-builder-preview', 'Preview'], ['vf-builder-export', 'Export']].map(([id, label]) =>
          h(Link, { key: id, href: '#' + id, onClick: id === 'vf-builder-roles' ? () => setAdvanced(true) : undefined }, label)))),
    h('div', { className: 'vf-docs-studio-bar' },
      h('div', { className: 'vf-docs-studio-bar-group' },
        h(Text, { as: 'strong', variant: 'label-md' }, 'Build your theme'),
        h(Text, { as: 'span', className: 'vf-docs-studio-bar-description' },
          overrideCount + ' token override' + (overrideCount === 1 ? '' : 's') +
          ' · light and dark stylesheets')),
      h('div', { className: 'vf-docs-studio-inline-actions' },
        h(Button, { type: 'button', size: 'sm', variant: 'secondary', disabled: !history.past.length, onClick: () => { dispatch({ type: 'undo' }); setStatus('Previous edit restored'); } }, 'Undo'),
        h(Button, { type: 'button', size: 'sm', variant: 'secondary', disabled: !history.future.length, onClick: () => { dispatch({ type: 'redo' }); setStatus('Edit reapplied'); } }, 'Redo'),
        h(Button, { type: 'button', size: 'sm', variant: 'secondary', disabled: !valid || name.length > 75, onClick: () => { const copy = { ...draft, name: name + '-copy' }; edit(() => copy); try { storeTheme(window.localStorage, draft); storeTheme(window.localStorage, copy); setSaved(savedThemes(window.localStorage)); setSavedName(copy.name); setStatus('Theme duplicated and saved'); } catch { setStatus('Theme duplicated in this workspace; local storage unavailable'); } } }, 'Duplicate'),
        h(Button, { type: 'button', size: 'sm', variant: 'secondary',
          onClick: reset, 'data-vf-docs-builder-reset': '' }, 'Reset theme'))),
    h(Segment, { label: 'Customization mode', value: advanced ? 'advanced' : 'simple', onChange: next => setAdvanced(next === 'advanced'), items: [['simple', 'Simple'], ['advanced', 'Advanced']], testId: 'studio-mode' }),
    h(Segment, { label: 'Builder editing appearance', value: appearance, testId: 'builder-appearance', onChange: setAppearance, items: [['light','Light'],['dark','Dark']] }),
    h('nav', { className: 'vf-docs-studio-categories', 'aria-label': 'Customize theme' }, ...categories.map(([id, label]) => h(ToggleButton, { key: id, type: 'button', pressed: category === id, onClick: () => chooseCategory(id) }, label))),
    h('div', { className: 'vf-docs-builder-workspace', 'data-advanced': advanced ? 'true' : 'false' },
      h('section', { className: 'vf-docs-studio-section', id: 'vf-builder-design',
        'aria-labelledby': 'vf-builder-design-title' },
        h(Text, { as: 'h2', variant: 'heading-md', id: 'vf-builder-design-title' }, 'Customize · ' + categories.find(([id]) => id === category)[1]),
        h('label', { className: 'vf-docs-studio-field', htmlFor: 'vf-builder-name' },
          h(Text, { as: 'span' }, 'Theme name'),
          h(Input, { id: 'vf-builder-name', value: name, onChange: (e) => setName(e.target.value),
            'aria-invalid': !valid, 'aria-describedby': valid ? undefined : 'vf-builder-name-error',
            'data-vf-docs-builder-name': '' })),
        !valid ? h(Text, { as: 'p', id: 'vf-builder-name-error', role: 'alert' },
          'Use a lowercase slug starting with a letter; light, dark and system are reserved.') : null,
        category === 'colors' ? h(Flow, { gap: 'sm' },
        h('label', { className: 'vf-docs-studio-field', htmlFor: 'vf-builder-palette' },
          h(Text, { as: 'span' }, 'Palette family'),
          h(NativeSelect, { id: 'vf-builder-palette', value: palette,
            'data-vf-docs-builder-palette': '', onChange: (e) => {
              setPalette(e.target.value); setStatus('Palette family updated');
            } },
            ...presets.map((p) => h('option', { key: p.id, value: p.id }, p.label)))),
        h('div', { className: 'vf-docs-builder-palette-preview',
          'aria-label': 'Palette shade preview' },
          ...Object.entries(shades).map(([level, color]) =>
            h('span', { key: level, title: level + ' · ' + color,
              'aria-hidden': 'true', style: { backgroundColor: color } }))),
        h('label', { className: 'vf-docs-studio-field', htmlFor: 'vf-builder-shade' },
          h(Text, { as: 'span' }, 'Primary shade'),
          h(NativeSelect, { id: 'vf-builder-shade', value: shade,
            onChange: (e) => setShade(e.target.value) },
            ...Object.keys(shades).map((v) => h('option', { key: v, value: v }, v)))),
        h(Picker, { value: shades[shade], onValueChange: (color) => {
          if (validHex(color)) edit(previous => ({ ...previous, paletteOverrides: { ...previous.paletteOverrides, [shade]: color } })); setStatus('Shade updated');
        }, label: 'Builder shade hex', testId: 'builder-shade' })) : null,
        category === 'typography' ? h(Flow, { gap: 'sm' },
          simpleChoice('font-family-sans', 'Interface font', [['system-ui, sans-serif','System sans'],['Arial, sans-serif','Arial'],['Georgia, serif','Georgia']]),
          simpleChoice('font-size-md', 'Base text size', [['0.875rem','Small'],['1rem','Standard'],['1.125rem','Large']]),
          simpleChoice('font-size-3xl', 'Large heading size', [['1.75rem','Compact'],['2.25rem','Standard'],['2.75rem','Large']]),
          simpleChoice('control-font-family', 'Control font', [['system-ui, sans-serif','System sans'],['Arial, sans-serif','Arial'],['Georgia, serif','Georgia']]),
          simpleChoice('control-font-size', 'Control text size', [['0.875rem','Small'],['0.9375rem','Standard'],['1.125rem','Large']]),
          simpleChoice('control-font-weight', 'Control text weight', [['400','Regular'],['500','Medium'],['600','Semibold'],['700','Bold']])) : null,
        category === 'spacing' ? h(Flow, { gap: 'sm' },
          simpleChoice('space-sm', 'Small spacing', [['0.25rem','Tight'],['0.5rem','Standard'],['0.75rem','Relaxed']]),
          simpleChoice('space-md', 'Base spacing', [['0.75rem','Tight'],['1rem','Standard'],['1.25rem','Relaxed']]),
          simpleChoice('space-lg', 'Large spacing', [['1rem','Tight'],['1.5rem','Standard'],['2rem','Relaxed']])) : null,
        category === 'sizing' ? h(Flow, { gap: 'sm' },
          simpleChoice('control-height-sm', 'Small control height', [['1.75rem','Compact'],['2rem','Standard'],['2.5rem','Large']]),
          simpleChoice('control-height-md', 'Medium control height', [['2rem','Small'],['2.5rem','Standard'],['3rem','Large']]),
          simpleChoice('control-height-lg', 'Large control height', [['2.5rem','Compact'],['3rem','Standard'],['3.5rem','Large']]),
          h(Text, { as: 'p', variant: 'body-sm' }, 'Density is a preview setting, not a saved theme property.')) : null,
        category === 'shape' ? h(Flow, { gap: 'sm' },
        h('label', { className: 'vf-docs-studio-field-label', htmlFor: 'vf-builder-radius' },
          'Surface radius · ' + radius + 'px'),
        h(Slider, { id: 'vf-builder-radius', min: 0, max: 24, step: 2, value: radius,
          onChange: (e) => setRadius(Number(e.target.value)) }),
          simpleChoice('control-radius', 'Control radius', [['0','Square'],['4px','Subtle'],['8px','Rounded'],['16px','Soft']]),
          h(Text, { as: 'p', variant: 'body-sm' }, 'The shared radius recipe applies to both appearances unless explicitly overridden. Borders use semantic colors in Advanced mode.')) : null,
        category === 'elevation' ? h(Flow, { gap: 'sm' },
          simpleChoice('shadow-md', 'Surface elevation', [['none','Flat'],['0 4px 12px #0000001f','Subtle'],['0 12px 24px #00000033','Elevated']]),
          simpleChoice('shadow-lg', 'Large surface elevation', [['none','Flat'],['0 12px 24px #00000033','Subtle'],['0 24px 48px #00000044','Elevated']])) : null,
        category === 'motion' ? h(Flow, { gap: 'sm' },
          simpleChoice('control-motion-duration', 'Control transitions', [['0ms','None'],['120ms','Quick'],['240ms','Relaxed']]),
          simpleChoice('motion-duration-loading-spin', 'Spinner duration', [['350ms','Quick'],['700ms','Standard'],['1400ms','Slow']]),
          h(Text, { as: 'p', variant: 'body-sm' }, 'System reduced-motion preferences continue to take precedence.')) : null,
        category === 'components' ? componentEditor() : null,
        h(Text, { as: 'p', variant: 'body-sm', tone: 'secondary' }, 'Editing ' + appearance + ' appearance. Preview controls do not change theme identity.')),

      h('section', { className: 'vf-docs-studio-section', id: 'vf-builder-roles', hidden: !advanced,
        'aria-labelledby': 'vf-builder-roles-title' },
        h(Text, { as: 'h2', variant: 'heading-md', id: 'vf-builder-roles-title' }, '2 · Semantic token editor'),
        h(Text, { as: 'p' }, 'Switch appearances and change only the React color roles your brand needs. CSS output is available separately for portable delivery.'),
        h('div', { className: 'vf-docs-builder-filter-row' },
          h('label', { className: 'vf-docs-studio-field', htmlFor: 'vf-builder-filter' },
            h(Text, { as: 'span' }, 'Search tokens'),
            h(Input, { type: 'search', id: 'vf-builder-filter', value: query,
              onChange: (e) => setQuery(e.target.value), 'data-vf-docs-builder-filter': '' })),
          h('label', { className: 'vf-docs-studio-field', htmlFor: 'vf-builder-group' },
            h(Text, { as: 'span' }, 'Category'),
            h(NativeSelect, { id: 'vf-builder-group', value: group,
              onChange: (e) => setGroup(e.target.value) },
              ...groups.map((g) => h('option', { key: g, value: g }, g))))),
        h('label', { className: 'vf-docs-studio-check' },
          h(Checkbox, { checked: changedOnly, onChange: (e) => setChangedOnly(e.target.checked),
            'data-vf-docs-builder-changed-only': '' }),
          h(Text, { as: 'span' }, 'Only changed roles')),
        h('div', { className: 'vf-docs-builder-role-workspace' },
          h(TokenList, { roles: visible, selected: role, onSelect: setRole, theme: current }),
          h('div', { className: 'vf-docs-builder-role-detail',
            'data-vf-docs-builder-role-detail': '' },
            h(Text, { as: 'h3', variant: 'heading-sm' }, friendly(role)),
            h(Code, null, 'colors.' + role),
            h(Picker, { value, onValueChange: editRole,
              label: 'Builder role hex', testId: 'builder-role' }),
            h(Text, { as: 'p' }, overridden ? 'Custom override for ' + appearance :
              'Using generated ' + appearance + ' color'),
            h(Button, { type: 'button', size: 'sm', variant: 'secondary',
              onClick: restoreRole, disabled: !overridden,
              'data-vf-docs-builder-restore-role': '' }, 'Restore role'))),
        h(Text, { as: 'h3', variant: 'heading-sm' }, 'Foundation and component tokens'),
        h('label', { className: 'vf-docs-studio-field' },
          h(Text, { as: 'span' }, 'Search foundation and component tokens'),
          h(Input, { type: 'search', value: foundationQuery, onChange: e => setFoundationQuery(e.target.value) })),
        h('label', { className: 'vf-docs-studio-field' },
          h(Text, { as: 'span' }, 'Token group'),
          h(NativeSelect, { 'aria-label': 'Token group', value: foundationCategory, onChange: e => setFoundationCategory(e.target.value) }, h('option', { value: 'all' }, 'All groups'), ...[...new Set(foundationEntries.map(([, entry]) => entry.group))].map(group => h('option', { key: group, value: group }, friendly(group))))),
        h('label', { className: 'vf-docs-studio-field' },
          h(Text, { as: 'span' }, 'Token'),
          h(NativeSelect, { 'aria-label': 'Token', value: foundationId, onChange: e => { setFoundationId(e.target.value); setFoundationValue(''); } },
            ...[...shownFoundation, ...(!shownFoundation.some(([id]) => id === foundationId) ? [[foundationId, foundFoundation]] : [])]
              .map(([id, entry]) => h('option', { key: id, value: id }, entry.description)))),
        h(Text, { as: 'p' }, foundFoundation.description + '. Current value: ' + (currentFoundation ?? 'Inherited CSS default')),
        h('label', { className: 'vf-docs-studio-field' },
          h(Text, { as: 'span' }, 'New token value'),
          h(Input, { value: foundationValue, placeholder: permittedHint(foundFoundation), onChange: e => setFoundationValue(e.target.value), 'aria-invalid': !!foundationValue && !permittedValue(foundFoundation, foundationValue) })),
        h(Text, { as: 'p', variant: 'body-sm' }, permittedHint(foundFoundation)),
        h('div', { className: 'vf-docs-studio-inline-actions' },
          h(Button, { type: 'button', disabled: !permittedValue(foundFoundation, foundationValue), onClick: () => { setOverride(foundationId, foundationValue.trim()); setFoundationValue(''); setStatus('Token updated'); } }, 'Apply token'),
          h(Button, { type: 'button', variant: 'secondary', disabled: existingFoundation === undefined, onClick: () => setOverride(foundationId, undefined) }, 'Restore token'))),
    h('section', { className: 'vf-docs-studio-section', id: 'vf-builder-preview',
      'aria-labelledby': 'vf-builder-preview-title' },
      h('div', { className: 'vf-docs-studio-panel-head' },
        h('div', null, h(Text, { as: 'h2', variant: 'heading-md', id: 'vf-builder-preview-title' }, '3 · Live preview'),
          h(Text, { as: 'p' }, scene === 'context' ? 'Relevant components for ' + categories.find(([id]) => id === category)[1] + '. Changes appear here immediately.' : 'Full application scene. Preview settings are not saved in your theme.')),
        h(Segment, { label: 'Builder preview scene', value: scene, onChange: setScene,
          testId: 'builder-preview', items: [['context', 'Contextual'], ['dashboard', 'Dashboard'], ['form', 'Form'], ['feedback', 'Feedback']] })),
      h(Segment, { label: 'Preview appearance', value: previewAppearance, onChange: setPreviewAppearance, items: [['compare','Compare'],['light','Light'],['dark','Dark']], testId: 'preview-appearance' }),
      h(Segment, { label: 'Preview direction', value: direction, onChange: setDirection, items: [['ltr','LTR'],['rtl','RTL']], testId: 'preview-direction' }),
      h(Segment, { label: 'Preview density', value: density, onChange: setDensity, items: [['comfortable','Comfortable'],['compact','Compact']], testId: 'preview-density' }),
      h(Segment, { label: 'Preview viewport', value: viewport, onChange: setViewport, items: [['auto','Flexible'],['mobile','320px']], testId: 'preview-viewport' }),
      h('div', { className: 'vf-docs-studio-scene-grid vf-docs-builder-preview-grid', 'data-preview-appearance': previewAppearance },
        ...modes.filter(mode => previewAppearance === 'compare' || mode === previewAppearance).map(mode => h(PreviewScene, { key: mode, theme: definitions[mode].theme, view: scene === 'context' ? category : scene, component, direction, density, viewport }))),
      h('div', { className: 'vf-docs-builder-contrasts' },
        h(AccentContrast, { theme: definitions.light.theme }),
        h(AccentContrast, { theme: definitions.dark.theme })))),
    h(Text, { as: 'p', role: 'status', 'aria-live': 'polite', 'data-vf-docs-builder-notice': '' }, status),
    h('section', { className: 'vf-docs-studio-section', id: 'vf-builder-export',
      'aria-labelledby': 'vf-builder-export-title' },
      h('div', { className: 'vf-docs-studio-panel-head' },
        h('div', null, h(Text, { as: 'h2', variant: 'heading-md', id: 'vf-builder-export-title' }, '4 · Export your theme'),
          h(Text, { as: 'p' }, 'Copy typed React code, portable CSS, a versioned draft, the schema or an AI customization prompt.')),
        h(Segment, { label: 'Builder export format', value: format, onChange: (next) => {
          setFormat(next); setExportStatus('');
        }, testId: 'builder-export', items: [['function', 'TypeScript'], ['css', 'CSS'], ['json','JSON'], ['schema','Schema'], ['ai','AI prompt']] })),
      h('div', { className: 'vf-docs-customization-code' },
        h(CodeBlock, { tabIndex: 0, 'data-vf-docs-builder-code': format }, source)),
      h('div', { className: 'vf-docs-studio-inline-actions' },
        h(Button, { type: 'button', variant: 'primary', onClick: copy, disabled: !valid,
          'data-vf-docs-builder-copy': '' }, 'Copy ' + formatLabel),
        h(Button, { type: 'button', variant: 'secondary', onClick: download,
          disabled: !valid, 'data-vf-docs-builder-download': '' }, 'Download ' + formatLabel)),
      h(Text, { as: 'p', role: 'status', 'aria-live': 'polite',
        'data-vf-docs-builder-export-status': '' }, exportStatus),
      h(Text, { as: 'p' }, 'React: use createTheme and renderThemeCss, then select the theme with ThemeScope. Native Web: load generated CSS after canonical Web styles and apply data-vf-theme to a scope. Angular, Vue and Elements use the same inherited CSS contract where supported; no separate typed authoring API is claimed. ' +
        'Theme authoring does not guarantee accessibility; review interaction states and contrast.')),
    h('section', { className: 'vf-docs-studio-section', 'aria-labelledby': 'vf-studio-import' },
      h(Text, { as: 'h2', id: 'vf-studio-import', variant: 'heading-md' }, 'Import and reuse'),
      h(Text, { as: 'p' }, 'Paste a Theme Studio v1 JSON draft. Import validates the version, known token identities and safe values before replacing your current work. Preview preferences are not exported.'),
      h('label', { className: 'vf-docs-studio-field' },
        h(Text, { as: 'span' }, 'Theme JSON'),
        h(Textarea, { value: importText, onChange: e => setImportText(e.target.value), rows: 5, 'aria-invalid': !!importError })),
      h('label', { className: 'vf-docs-studio-field' }, h(Text, { as: 'span' }, 'Or import a JSON file'),
        h(Input, { type: 'file', accept: '.json,application/json', onChange: async e => { const file = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (!file) return; try { if (file.size > 100000) throw new Error('Theme file exceeds 100 KB'); importDraft(await file.text()); } catch (error) { setImportError(error.message); } } })),
      importError ? h(Text, { as: 'p', role: 'alert' }, importError) : null,
      saved.length ? h('label', { className: 'vf-docs-studio-field' }, h(Text, { as: 'span' }, 'Saved themes'), h(NativeSelect, { 'aria-label': 'Saved themes', value: savedName, onChange: e => setSavedName(e.target.value) }, h('option', { value: '' }, 'Most recent'), ...saved.map(item => h('option', { key: item.name, value: item.name }, item.name)))) : null,
      h('div', { className: 'vf-docs-studio-inline-actions' },
        h(Button, { type: 'button', disabled: !importText.trim(), onClick: () => importDraft(importText) }, 'Import JSON'),
        h(Button, { type: 'button', variant: 'secondary', disabled: !valid, onClick: saveDraft }, 'Save local draft'),
        h(Button, { type: 'button', variant: 'secondary', onClick: loadDraft }, 'Load local draft'))),
    h('footer', { className: 'vf-docs-studio-footer' },
      h(Link, { href: links.themes }, 'Theming'),
      h(Link, { href: links.tokens }, 'Design tokens')));
}
