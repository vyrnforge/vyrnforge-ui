import { appShellStudioModel, sideNavStudioModel } from './navigation-playground-model.mjs';
import { defaultsFor, changeConfiguration, normalizeConfiguration, configurationGroups } from './playground-config.mjs';
import { readNativeTheme, nativeThemeCss } from './native-theme-authoring.mjs';

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const flow = 'data-vf-flow data-vf-flow-gap="sm"';
const inline = 'data-vf-flow data-vf-flow-direction="inline" data-vf-flow-wrap="wrap" data-vf-flow-align="center" data-vf-flow-gap="xs"';
const button = 'type="button" data-vf-button data-vf-size="sm" data-vf-variant="secondary"';
const modelFor = id => id === 'app-shell' ? appShellStudioModel : id === 'side-nav' ? sideNavStudioModel : null;
const workspaceMarker = /const workspaceDefaults = \{[\s\S]*?\n  \};/;
const safeJson = value => JSON.stringify(value, null, 2).replaceAll('<', '\\u003c');

export function nativeAppShellSource(authored, config) {
  if (!workspaceMarker.test(authored)) throw new Error('Native AppShell source defaults missing');
  const declared = JSON.parse(authored.match(workspaceMarker)[0].replace('const workspaceDefaults = ', '').slice(0,-1));
  const defaults = defaultsFor(appShellStudioModel.fields);
  if (Object.keys(defaults).length !== Object.keys(declared).length || Object.keys(defaults).some(key => defaults[key] !== declared[key])) {
    throw new Error('Native AppShell Studio defaults differ from the shared model');
  }
  return authored.replace(workspaceMarker, () => 'const workspaceDefaults = ' + safeJson(normalizeConfiguration(appShellStudioModel.fields, config)).replaceAll('\n', '\n  ') + ';');
}

// Artwork is decorative; native destination semantics are independent of the glyph.
const destinations = [
  ['overview', 'Overview', 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'],
  ['projects', 'Projects', 'M3 7V5h6l2 3h10v11H3z'],
  ['settings', 'Settings', 'M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2.1 2.1 M16.3 16.3l2.1 2.1 M5.6 18.4l2.1-2.1 M16.3 7.7l2.1-2.1 M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8'],
];

export function nativeSideNavSource(input) {
  const config = normalizeConfiguration(sideNavStudioModel.fields, input);
  const attrs = ['data-vf-side-nav', 'aria-label="Workspace"', 'data-vf-variant="' + config.variant + '"', 'data-vf-size="' + config.size + '"'];
  if (config.layout === 'bottom') attrs.push('data-vf-layout="bottom"');
  else if (config.orientation === 'horizontal') attrs.push('data-vf-orientation="horizontal"');
  if (config.collapsed) attrs.push('data-vf-collapsed="true"');
  const items = destinations.map(([id, label, path]) =>
    '    <li data-vf-side-nav-item>\n' +
    '      <a data-vf-side-nav-link href="/' + id + '"' +
    (config.current === id ? ' aria-current="page"' : '') +
    (config.collapsed ? ' title="' + label + '"' : '') + '>\n' +
    (config.artwork ? '        <span data-vf-side-nav-leading aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="' + path + '"/></svg></span>\n' : '') +
    '        <span data-vf-side-nav-label>' + label + '</span>\n' +
    '      </a>\n    </li>').join('\n');
  return '<nav ' + attrs.join(' ') + '>\n  <ul data-vf-side-nav-list>\n' + items + '\n  </ul>\n</nav>';
}

function previewMarkup(id, source, config) {
  if (id === 'app-shell') {
    // The consumer source is unchanged; this bridge exists only in the trusted
    // docs preview, allowing live configuration without remounting the draft.
    const marker = '  applyOptions(workspaceDefaults);';
    if (!source.includes(marker)) throw new Error('Native workspace configuration bridge missing');
    return source.replace(marker, "  root.setAttribute('data-workspace-embedded', '');\n" + marker +
      "\n  root.addEventListener('vf-docs-studio-config', event => applyOptions(event.detail));\n  root.dataset.vfDocsStudioReady = '';");
  }
  const width = config.layout === 'bottom' ? '24rem' : config.orientation === 'horizontal' ? '100%' : config.collapsed ? '4rem' : '15rem';
  return '<div data-native-side-nav-preview style="max-inline-size:' + width + ';margin-inline:auto">' + source + '</div><p data-native-side-nav-focus role="status" hidden></p>';
}

function previewDocument(id, source, config, styleHref) {
  return '<!doctype html><html lang="en" data-vf-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Native Web preview</title><link rel="stylesheet" href="' + escape(styleHref) + '"><style>body{margin:0;background:var(--vf-color-surface);color:var(--vf-color-text);font-family:var(--vf-font-family-sans)}*,*::before,*::after{box-sizing:border-box}</style></head><body>' +
    previewMarkup(id, source, config) + '</body></html>';
}

function controlOptions(options, selected) {
  return options.map(({value,label}) => '<option value="' + escape(value) + '"' + (value === selected ? ' selected' : '') + '>' + escape(label) + '</option>').join('');
}
function fieldMarkup(field, config) {
  const name = 'native-studio-' + field.key;
  const common = ' id="' + name + '" data-native-field="' + escape(field.key) + '"';
  const desc = field.description ? '<span data-vf-text data-vf-text-variant="body-sm" id="' + name + '-description">' + escape(field.description) + '</span>' : '';
  const described = field.description ? ' aria-describedby="' + name + '-description"' : '';
  const control = field.kind === 'choice'
    ? '<select data-vf-native-select' + common + described + '>' + controlOptions(field.options, config[field.key]) + '</select>'
    : '<input ' + (field.kind === 'boolean' ? 'data-vf-checkbox type="checkbox"' + (config[field.key] ? ' checked' : '') :
      'data-vf-input type="' + (field.kind === 'number' ? 'number' : 'text') + '" value="' + escape(config[field.key]) + '"' +
      (field.kind === 'number' ? ' min="' + field.min + '" max="' + field.max + '" step="' + field.step + '"' : '')) + common + described + '>';
  return '<div class="vf-docs-playground-field" ' + flow + ' data-native-field-wrap="' + escape(field.key) + '"><label for="' + name + '">' +
    escape(field.label) + '</label>' + control + desc + '</div>';
}

export function renderNativeNavigationStudio({ id, authoredSource, styleHref, moduleHref }) {
  const model = modelFor(id);
  if (!model) return '';
  const config = defaultsFor(model.fields);
  const source = id === 'app-shell' ? nativeAppShellSource(authoredSource, config) : nativeSideNavSource(config);
  const groups = configurationGroups(model.fields, model.sections);
  const title = id === 'app-shell' ? 'AppShell' : 'SideNav';
  const initialCategory = model.fields.length <= 7 ? 'all' : groups[0].id;
  const choices = groups.map(group => ({value:group.id,label:group.label})).concat({value:'all',label:'All properties'});
  const select = (name, values) => '<select data-vf-native-select aria-label="' + name + '" data-native-env="' + name + '">' +
    controlOptions(values.map(([value,label]) => ({value,label})), values[0][0]) + '</select>';
  return '<div class="vf-docs-playground" data-vf-docs-component-playground="' + title + '" data-vf-docs-component-studio data-native-navigation-studio="' + id + '" data-native-style-href="' + escape(styleHref) + '"' + (model.canvas ? ' data-vf-docs-playground-canvas-size="' + model.canvas + '"' : '') + '>' +
    '<div class="vf-docs-studio-toolbar" ' + flow + '><h3>Scenarios</h3><p data-native-scenario>Loaded: Default</p><fieldset data-native-enhancement disabled class="vf-docs-playground-options" ' + flow + '><legend data-vf-visually-hidden>Scenarios and preview environment</legend><div ' + inline + '>' +
    model.presets.map((preset,i) => '<button ' + button + ' data-native-preset="' + i + '">' + escape(preset.label) + '</button>').join('') + '</div><div ' + inline + '>' +
    select('Preview width',[['fluid','Responsive width'],['320','Up to 320 px'],['480','Up to 480 px'],['768','Up to 768 px'],['1024','Up to 1024 px']]) +
    select('Preview appearance',[['inherit','Page appearance'],['light','Light preview'],['dark','Dark preview']]) +
    select('Preview direction',[['inherit','Page direction'],['ltr','Left to right'],['rtl','Right to left']]) +
    '<button ' + button + ' data-native-load-theme>Load Studio theme</button><label data-native-theme-picker hidden>Saved theme <select data-vf-native-select aria-label="Playground theme" data-native-theme-mode><option value="default">Documentation theme</option><option value="light">Saved light</option><option value="dark">Saved dark</option></select></label><p data-native-theme-status role="status"></p>' +
    '</div></fieldset></div>' +
    '<div class="vf-docs-playground-workbench"><section class="vf-docs-component-playground-preview" aria-label="' + title + ' preview" ' + flow + '><h3>Preview</h3><iframe class="vf-docs-studio-viewport vf-docs-native-studio-frame" title="' + title + ' Native Web preview" srcdoc="' + escape(previewDocument(id, source, config, styleHref)) + '"></iframe></section>' +
    '<section class="vf-docs-playground-configuration" aria-label="Configuration" ' + flow + '><div ' + inline + '><h3>Configuration</h3><button ' + button + ' data-native-reset disabled aria-label="Reset playground">Reset</button></div>' +
    '<fieldset data-native-enhancement disabled class="vf-docs-playground-options" ' + flow + '><legend data-vf-visually-hidden>Configuration properties</legend><input data-vf-input type="search" data-native-search aria-label="Find properties" placeholder="Find a property…"><select data-vf-native-select data-native-category aria-label="Configuration categories">' +
    controlOptions(choices, initialCategory) + '</select>' +
    groups.map(group => '<fieldset class="vf-docs-playground-options" data-native-group="' + group.id + '"><legend>' + escape(group.label) + '</legend><div data-vf-auto-grid data-vf-auto-grid-gap="md" style="--vf-auto-grid-min-item-size:16rem">' +
      model.fields.filter(field => group.keys.includes(field.key)).map(field => fieldMarkup(field,config)).join('') + '</div></fieldset>').join('') +
    '<p data-native-no-fields hidden>No matching properties for this configuration.</p></fieldset></section></div>' +
    '<section class="vf-docs-playground-source" aria-label="Native Web usage" ' + flow + '><div ' + inline + '><h3>Native Web usage</h3><button ' + button + ' data-native-copy disabled aria-label="Copy code">Copy code</button></div><div role="region" aria-label="Generated Native Web usage"><pre data-vf-code-block tabindex="0" dir="ltr"><code data-native-source>' +
    escape(source) + '</code></pre></div><p role="status" class="vf-docs-playground-feedback" data-native-copy-status></p></section>' +
    '<details class="vf-docs-studio-events"><summary>Interaction inspector</summary><p>Recent observed interactions (last 12). Input contents are not recorded.</p><ol data-native-events aria-label="Preview events"></ol></details>' +
    '<noscript><p>Configuration requires JavaScript. The default native markup and source remain available; use the examples below for additional usage.</p></noscript></div><script type="module" src="' + escape(moduleHref) + '"></script>';
}

function connectStudio(root) {
  const id = root.dataset.nativeNavigationStudio;
  const model = modelFor(id);
  const groups = configurationGroups(model.fields, model.sections);
  const frame = root.querySelector('iframe');
  const code = root.querySelector('[data-native-source]');
  const authored = code.textContent;
  let config = defaultsFor(model.fields);
  let copyVersion = 0;
  let savedTheme = null;
  const themeMode = root.querySelector('[data-native-theme-mode]');
  const themeStatus = root.querySelector('[data-native-theme-status]');
  const controls = [...root.querySelectorAll('[data-native-field]')];
  const category = root.querySelector('[data-native-category]');
  const search = root.querySelector('[data-native-search]');
  const eventList = root.querySelector('[data-native-events]');
  const env = name => root.querySelector('[data-native-env="' + name + '"]').value;
  const sourceFor = () => id === 'app-shell' ? nativeAppShellSource(authored,config) : nativeSideNavSource(config);
  const report = label => {
    const item = document.createElement('li');
    item.textContent = label;
    eventList.append(item);
    while (eventList.children.length > 12) eventList.firstElementChild.remove();
  };
  function environment() {
    frame.style.inlineSize = env('Preview width') === 'fluid' ? '100%' : env('Preview width') + 'px';
    const doc = frame.contentDocument;
    const page = doc?.documentElement;
    if (!page) return;
    const theme = savedTheme?.[themeMode.value];
    root.querySelector('[data-native-env="Preview appearance"]').disabled = Boolean(theme);
    doc.querySelector('[data-native-draft-theme]')?.remove();
    if (theme) {
      const style = doc.createElement('style');
      style.dataset.nativeDraftTheme = '';
      style.textContent = nativeThemeCss(theme);
      doc.head.append(style);
      page.dataset.vfTheme = theme.name;
    } else page.dataset.vfTheme = env('Preview appearance') === 'inherit' ? document.documentElement.dataset.vfTheme || 'light' : env('Preview appearance');
    page.dir = env('Preview direction') === 'inherit' ? document.documentElement.dir || 'ltr' : env('Preview direction');
  }
  function syncControls() {
    const query = search.value.trim().toLowerCase();
    let any = false;
    for (const group of groups) {
      const node = root.querySelector('[data-native-group="' + group.id + '"]');
      let visible = false;
      for (const field of model.fields.filter(f => group.keys.includes(f.key))) {
        const control = controls.find(c => c.dataset.nativeField === field.key);
        const available = !field.available || field.available(config);
        const shown = (!field.hideWhenUnavailable || available) && (!query || (field.label + ' ' + field.key + ' ' + (field.description || '')).toLowerCase().includes(query));
        control.closest('[data-native-field-wrap]').hidden = !shown;
        control.disabled = !available;
        if (field.kind === 'boolean') control.checked = config[field.key];
        else control.value = String(config[field.key]);
        visible ||= shown;
      }
      node.hidden = !visible || (category.value !== 'all' && category.value !== group.id);
      any ||= !node.hidden;
    }
    root.querySelector('[data-native-no-fields]').hidden = any;
  }
  function applyPreview() {
    const doc = frame.contentDocument;
    if (!doc) return;
    if (id === 'app-shell') {
      const workspace = doc.querySelector('[data-vf-docs-studio-ready]');
      workspace?.dispatchEvent(new frame.contentWindow.CustomEvent('vf-docs-studio-config',{detail:config}));
    } else {
      const preview = doc.querySelector('[data-native-side-nav-preview]');
      if (!preview) return;
      const focused = doc.activeElement?.closest('a[data-vf-side-nav-link]')?.getAttribute('href');
      preview.style.maxInlineSize = config.layout === 'bottom' ? '24rem' : config.orientation === 'horizontal' ? '100%' : config.collapsed ? '4rem' : '15rem';
      preview.innerHTML = sourceFor();
      doc.querySelector('[data-native-side-nav-focus]').hidden = true;
      if (focused) [...preview.querySelectorAll('a')].find(link => link.getAttribute('href') === focused)?.focus();
    }
  }
  function update({reset=false}={}) {
    copyVersion++;
    root.querySelector('[data-native-copy-status]').textContent = '';
    code.textContent = sourceFor();
    syncControls();
    if (reset) frame.srcdoc = previewDocument(id, code.textContent, config, root.dataset.nativeStyleHref);
    else applyPreview();
    environment();
  }
  function restore(values={}, label='Default') {
    config = normalizeConfiguration(model.fields,{...defaultsFor(model.fields),...values});
    root.querySelector('[data-native-scenario]').textContent = 'Loaded: ' + label;
    eventList.replaceChildren();
    search.value = '';
    update({reset:true});
  }
  root.querySelectorAll('[data-native-preset]').forEach(button => button.addEventListener('click', () => {
    const preset = model.presets[Number(button.dataset.nativePreset)];
    restore(preset.values,preset.label);
  }));
  root.querySelector('[data-native-reset]').addEventListener('click', () => restore());
  category.addEventListener('change', () => { if (category.value !== 'all') search.value = ''; syncControls(); });
  search.addEventListener('input', () => { category.value = 'all'; syncControls(); });
  for (const control of controls) control.addEventListener('change', () => {
    const field = model.fields.find(f => f.key === control.dataset.nativeField);
    const value = field.kind === 'boolean' ? control.checked : field.kind === 'number' ? control.valueAsNumber : control.value;
    config = changeConfiguration(model.fields,config,{[field.key]:value});
    report('Configuration changed: ' + field.label);
    update();
  });
  root.querySelectorAll('[data-native-env]').forEach(control => control.addEventListener('change',environment));
  themeMode.addEventListener('change',environment);
  root.querySelector('[data-native-load-theme]').addEventListener('click', () => {
    try {
      savedTheme = readNativeTheme(window.localStorage);
      themeMode.value = savedTheme ? 'light' : 'default';
      root.querySelector('[data-native-theme-picker]').hidden = !savedTheme;
      themeStatus.textContent = savedTheme ? 'Loaded saved Theme Studio draft.' : 'Save a local draft in Theme Studio first.';
    } catch (error) {
      savedTheme = null;
      themeMode.value = 'default';
      root.querySelector('[data-native-theme-picker]').hidden = true;
      themeStatus.textContent = 'Unable to load theme: ' + error.message;
    }
    environment();
  });
  root.querySelector('[data-native-copy]').addEventListener('click',async () => {
    const version = ++copyVersion;
    const status = root.querySelector('[data-native-copy-status]');
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(code.textContent);
      if (version === copyVersion) status.textContent = 'Native Web usage copied.';
    } catch {
      if (version !== copyVersion) return;
      code.closest('pre').focus();
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(code);
      selection?.removeAllRanges();
      selection?.addRange(range);
      status.textContent = 'Source selected. Use your device copy command.';
    }
  });
  let attachedDocument;
  function ready() {
    const doc = frame.contentDocument;
    if (!doc || doc === attachedDocument) return;
    if (id === 'app-shell' && !doc.querySelector('[data-vf-docs-studio-ready]')) return;
    if (id === 'side-nav' && !doc.querySelector('[data-native-side-nav-preview]')) return;
    attachedDocument = doc;
    if (id === 'side-nav') {
      const focusLabel = doc.querySelector('[data-native-side-nav-focus]');
      doc.addEventListener('focusin', event => {
        const link = event.target.closest?.('a[data-vf-side-nav-link]');
        focusLabel.hidden = !link || !config.collapsed;
        if (!focusLabel.hidden) focusLabel.textContent = 'Navigation: ' + link.textContent.trim();
      });
      doc.addEventListener('focusout', () => { focusLabel.hidden = true; });
    }
    doc.addEventListener('click',event => {
      const link = event.target.closest?.('a[data-vf-side-nav-link]');
      if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      if (id === 'side-nav') {
        event.preventDefault();
        config = changeConfiguration(model.fields,config,{current:link.getAttribute('href').slice(1)});
        update();
      }
      report('Destination activated');
    });
    root.querySelectorAll('[data-native-enhancement], [data-native-reset], [data-native-copy]').forEach(node => { node.disabled = false; });
    syncControls();
    applyPreview();
    environment();
  }
  frame.addEventListener('load',ready);
  ready();
  new MutationObserver(environment).observe(document.documentElement,{attributes:true,attributeFilter:['data-vf-theme','dir']});
}

if (typeof document !== 'undefined') {
  for (const root of document.querySelectorAll('[data-native-navigation-studio]')) connectStudio(root);
}
