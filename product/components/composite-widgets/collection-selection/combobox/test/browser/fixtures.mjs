const items = [
  { key: 'react', value: 'React', label: 'React' },
  { key: 'angular', value: 'Angular', label: 'Angular', disabled: true },
  { key: 'vue', value: 'Vue', label: 'Vue' },
  { key: 'svelte', value: 'Svelte', label: 'Svelte' },
];
const cities = [
  { key: 'istanbul', value: 'city-istanbul', label: 'İstanbul' },
  { key: 'isparta', value: 'city-isparta', label: 'Isparta' },
];
const controlledItems = [
  { key: 'react', value: 'react-key', label: 'React' },
  { key: 'vue', value: 'vue-key', label: 'Vue' },
];
const before = '<button id="before" type="button">Before</button>';
const after = '<button id="after" type="button" style="position: fixed; right: 16px; bottom: 16px">After</button>';
function options(prefix, rows) {
  return rows
    .map(
      (row) =>
        `<button id="${prefix}-${row.key}" type="button" role="option" tabindex="-1" aria-selected="false" data-vf-combobox-option data-value="${row.value}" data-vf-text-value="${row.label}"${row.disabled ? ' disabled aria-disabled="true"' : ''}>${row.label}</button>`,
    )
    .join('');
}
function ready() {
  document.body.dataset.comboReady = 'true';
}
function changed(value) {
  document.body.dataset.comboValue = value;
}
const web = `${before}<input id="web-input" aria-label="Framework" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="web-listbox" data-vf-combobox-input><div id="web-listbox" role="listbox" aria-labelledby="web-input" data-vf-combobox-content popover="auto">${options('web', items)}</div>${after}`;

export const browserFixture = {
  component: 'combobox',
  title: 'Combobox browser fixture',
  heading: 'Combobox browser fixture',
  ports: {
    web: { body: web },
    react: { story: 'createReactStory' },
    vue: { story: 'createVueStory' },
    angular: { story: 'createAngularStory', selector: 'vf-combobox-test' },
    elements: { story: 'createElementsStory' },
  },
};

export async function createReactStory() {
  const { createElement: h, Fragment, useEffect, useState } = await import('react');
  const { Autocomplete, ComboboxRoot, ComboboxInput, ComboboxContent, ComboboxOption } =
    await import('@vyrnforge/react/combobox');
  function App() {
    const [controlledValue, setControlledValue] = useState('react-key');
    const [controlledQuery, setControlledQuery] = useState('React');
    const [accept, setAccept] = useState(false);
    const [advancedOptions, setAdvancedOptions] = useState(
      ['Zulu', 'Alpha', 'Beta', 'Gamma', 'Delta'].map((label) => ({ value: label, label })),
    );
    const [advancedValue, setAdvancedValue] = useState('');
    const [placement, setPlacement] = useState('bottom-start');
    const [direction, setDirection] = useState('ltr');
    const [createDraft, setCreateDraft] = useState('');
    const [more, setMore] = useState(true);
    useEffect(ready, []);
    const combo = (prefix, rows, label, locale) =>
      h(
        ComboboxRoot,
        { id: locale ? `${prefix}-root` : undefined, locale, onValueChange: changed },
        h(ComboboxInput, {
          'aria-label': label,
          ...(locale ? { id: `${prefix}-obsolete-input`, 'aria-controls': `${prefix}-obsolete-listbox` } : {}),
        }),
        h(
          ComboboxContent,
          { 'aria-label': label + ' options', ...(locale ? { id: `${prefix}-obsolete-listbox` } : {}) },
          ...rows.map((row) =>
            h(
              ComboboxOption,
              {
                key: row.key,
                id: `${prefix}-${row.key}`,
                value: row.value,
                textValue: row.label,
                disabled: row.disabled,
              },
              row.label,
            ),
          ),
        ),
      );
    return h(
      Fragment,
      null,
      h('button', { id: 'before', type: 'button' }, 'Before'),
      h(
        'fieldset',
        { id: 'combo-fieldset' },
        h('legend', null, 'Framework selection'),
        combo('react', items, 'Framework'),
      ),
      combo('react-locale', cities, 'Turkish city', 'tr'),
      h(
        'button',
        { id: 'after', type: 'button', style: { position: 'fixed', right: '16px', bottom: '16px' } },
        'After',
      ),
      h(
        'form',
        { id: 'autocomplete-form', onSubmit: (event) => event.preventDefault() },
        h(Autocomplete, {
          id: 'country-auto',
          label: 'Country autocomplete',
          options: [
            { value: 'id', label: 'Indonesia' },
            { value: 'sg', label: 'Singapore' },
            { value: 'my', label: 'Malaysia', disabled: true },
          ],
          name: 'country',
          required: true,
          labelPlacement: 'floating',
          fullWidth: true,
          clearable: true,
          clearLabel: 'Clear country',
          emptyText: 'No matches',
          toggleLabel: 'Show countries',
        }),
        h(Autocomplete, {
          label: 'Technology autocomplete',
          options: ['React', 'Angular', 'Vue'],
          multiple: true,
          defaultValue: ['React'],
          name: 'technology',
          removeLabel: (label) => 'Remove ' + label,
        }),
        h(Autocomplete, {
          label: 'Custom autocomplete',
          options: ['React', 'Vue'],
          freeSolo: true,
          name: 'custom',
          emptyText: 'No suggestions',
        }),
        h('button', { type: 'submit' }, 'Submit autocomplete'),
        h('button', { type: 'reset' }, 'Reset autocomplete'),
      ),
      h(
        'div',
        { id: 'advanced-auto-fixture', style: { marginInline: 'auto', width: '220px', marginBlock: '160px' } },
        h(Autocomplete, {
          id: 'advanced-auto',
          label: 'Advanced autocomplete',
          options: advancedOptions,
          value: advancedValue,
          onValueChange: setAdvancedValue,
          placement,
          dir: direction,
          fullWidth: true,
          popupWidth: 'content',
          minPopupWidth: '300px',
          maxPopupWidth: '300px',
          offset: '0px',
          sortOptions: (a, b) => a.label.localeCompare(b.label),
          limit: 2,
          groupBy: (option) => option.label[0],
          renderGroupLabel: (label) => h('span', { 'data-custom-heading': '' }, label),
          renderOption: (option, state) =>
            h(
              'span',
              {
                'data-custom-row': '',
                'data-highlighted': String(state.highlighted),
                'data-selected': String(state.selected),
              },
              option.label,
            ),
          slotStyles: { option: { className: 'advanced-row' }, popup: { style: { borderRadius: '12px' } } },
          renderFooter: (state) => 'Showing ' + state.shown + ' of ' + state.matched,
          hasMore: more,
          loadMoreLabel: 'Load additional options',
          onLoadMore: () => {
            setMore(false);
            document.body.dataset.moreRequested = 'true';
          },
          creatable: true,
          createLabel: (query) => 'Create "' + query + '"',
          onCreateRequest: setCreateDraft,
        }),
        h('button', { type: 'button', onClick: () => setPlacement('bottom-end') }, 'Align end'),
        h('button', { type: 'button', onClick: () => setPlacement('bottom-start') }, 'Align start'),
        h('button', { type: 'button', onClick: () => setPlacement('top-start') }, 'Align top start'),
        h('button', { type: 'button', onClick: () => setPlacement('top-end') }, 'Align top end'),
        h('button', { type: 'button', onClick: () => setDirection('rtl') }, 'Direction RTL'),
        createDraft && h('div', { role: 'status', id: 'create-draft' }, createDraft),
        createDraft &&
          h(
            'button',
            {
              type: 'button',
              onClick: () => {
                setAdvancedOptions((old) => [...old, { value: createDraft, label: createDraft }]);
                setAdvancedValue(createDraft);
                setCreateDraft('');
              },
            },
            'Approve new value',
          ),
        createDraft && h('button', { type: 'button', onClick: () => setCreateDraft('') }, 'Reject new value'),
      ),
      h('button', { id: 'accept-selection', type: 'button', onClick: () => setAccept(true) }, 'Accept selection'),
      h(
        'button',
        { id: 'external-selection', type: 'button', onClick: () => setControlledValue('react-key') },
        'External selection',
      ),
      h(
        ComboboxRoot,
        {
          id: 'controlled-combo',
          value: controlledValue,
          query: controlledQuery,
          onValueChange(next) {
            document.body.dataset.controlledValue = next;
            if (accept) setControlledValue(next);
          },
          onQueryChange(next) {
            document.body.dataset.controlledQuery = next;
            document.body.dataset.controlledQueryCount = String(
              Number(document.body.dataset.controlledQueryCount ?? 0) + 1,
            );
            if (next !== 'blocked') setControlledQuery(next === 'normalize-me' ? 'Vue' : next);
          },
        },
        h(ComboboxInput, { 'aria-label': 'Controlled framework', name: 'query' }),
        h(
          ComboboxContent,
          { 'aria-label': 'Controlled framework options' },
          ...controlledItems.map((row) =>
            h(
              ComboboxOption,
              { key: row.key, id: 'controlled-' + row.key, value: row.value, textValue: row.label },
              row.label,
            ),
          ),
        ),
      ),
    );
  }
  return h(App);
}

export async function createVueStory() {
  const { createSSRApp, h, onMounted, ref } = await import('vue');
  const { ComboboxRoot, ComboboxInput, ComboboxContent, ComboboxOption } = await import('@vyrnforge/vue/combobox');
  return createSSRApp({
    setup() {
      const controlledValue = ref('react-key');
      const controlledQuery = ref('React');
      const accept = ref(false);
      onMounted(ready);
      const combo = (prefix, rows, label, locale) =>
        h(ComboboxRoot, { id: locale ? `${prefix}-root` : undefined, locale, 'onUpdate:value': changed }, () => [
          h(ComboboxInput, {
            'aria-label': label,
            ...(locale ? { id: `${prefix}-obsolete-input`, 'aria-controls': `${prefix}-obsolete-listbox` } : {}),
          }),
          h(
            ComboboxContent,
            { 'aria-label': label + ' options', ...(locale ? { id: `${prefix}-obsolete-listbox` } : {}) },
            () =>
              rows.map((row) =>
                h(
                  ComboboxOption,
                  {
                    key: row.key,
                    id: `${prefix}-${row.key}`,
                    value: row.value,
                    textValue: row.label,
                    disabled: row.disabled,
                  },
                  () => row.label,
                ),
              ),
          ),
        ]);
      return () =>
        h('div', [
          h('button', { id: 'before', type: 'button' }, 'Before'),
          h('fieldset', { id: 'combo-fieldset' }, [
            h('legend', 'Framework selection'),
            combo('vue', items, 'Framework'),
          ]),
          combo('vue-locale', cities, 'Turkish city', 'tr'),
          h(
            'button',
            { id: 'after', type: 'button', style: { position: 'fixed', right: '16px', bottom: '16px' } },
            'After',
          ),
          h(
            'button',
            { id: 'accept-selection', type: 'button', onClick: () => (accept.value = true) },
            'Accept selection',
          ),
          h(
            'button',
            { id: 'external-selection', type: 'button', onClick: () => (controlledValue.value = 'react-key') },
            'External selection',
          ),
          h(
            ComboboxRoot,
            {
              id: 'controlled-combo',
              value: controlledValue.value,
              query: controlledQuery.value,
              'onUpdate:value': (next) => {
                document.body.dataset.controlledValue = next;
                if (accept.value) controlledValue.value = next;
              },
              'onUpdate:query': (next) => {
                document.body.dataset.controlledQuery = next;
                document.body.dataset.controlledQueryCount = String(
                  Number(document.body.dataset.controlledQueryCount ?? 0) + 1,
                );
                if (next !== 'blocked') controlledQuery.value = next === 'normalize-me' ? 'Vue' : next;
              },
            },
            () => [
              h(ComboboxInput, { 'aria-label': 'Controlled framework', name: 'query' }),
              h(ComboboxContent, { 'aria-label': 'Controlled framework options' }, () =>
                controlledItems.map((row) =>
                  h(
                    ComboboxOption,
                    { key: row.key, id: 'controlled-' + row.key, value: row.value, textValue: row.label },
                    () => row.label,
                  ),
                ),
              ),
            ],
          ),
        ]);
    },
  });
}

export async function createAngularStory() {
  await import('@angular/compiler');
  const { Component, afterNextRender, signal } = await import('@angular/core');
  const { VfComboboxRootDirective, VfComboboxInputDirective, VfComboboxContentDirective, VfComboboxOptionDirective } =
    await import('@vyrnforge/angular/combobox');
  class ComboboxTestApp {
    controlledValue = signal('react-key');
    controlledQuery = signal('React');
    accept = false;
    valueRequested(next) {
      document.body.dataset.controlledValue = next;
      if (this.accept) this.controlledValue.set(next);
    }
    queryRequested(next) {
      document.body.dataset.controlledQuery = next;
      document.body.dataset.controlledQueryCount = String(Number(document.body.dataset.controlledQueryCount ?? 0) + 1);
      if (next !== 'blocked') this.controlledQuery.set(next === 'normalize-me' ? 'Vue' : next);
    }
    constructor() {
      afterNextRender(ready);
    }
    changed = changed;
  }
  function combo(prefix, rows, label, locale = '') {
    return `<div vfComboboxRoot${locale ? ' id="' + prefix + '-root" locale="' + locale + '"' : ''} (valueChange)="changed($event)"><input vfComboboxInput aria-label="${label}"><div vfComboboxContent aria-label="${label} options">${rows.map((row) => `<button vfComboboxOption="${row.value}" id="${prefix}-${row.key}" textValue="${row.label}" [disabled]="${!!row.disabled}">${row.label}</button>`).join('')}</div></div>`;
  }
  Component({
    selector: 'vf-combobox-test',
    standalone: true,
    imports: [VfComboboxRootDirective, VfComboboxInputDirective, VfComboboxContentDirective, VfComboboxOptionDirective],
    template: `<main><h1>Combobox browser fixture</h1>${before}<fieldset id="combo-fieldset"><legend>Framework selection</legend>${combo('angular', items, 'Framework')}</fieldset>${combo('angular-locale', cities, 'Turkish city', 'tr')}${after}<button id="accept-selection" type="button" (click)="accept = true">Accept selection</button><button id="external-selection" type="button" (click)="controlledValue.set('react-key')">External selection</button><div vfComboboxRoot id="controlled-combo" [value]="controlledValue()" [query]="controlledQuery()" (valueChange)="valueRequested($event)" (queryChange)="queryRequested($event)"><input vfComboboxInput aria-label="Controlled framework" name="query"><div vfComboboxContent aria-label="Controlled framework options">${controlledItems.map((row) => `<button vfComboboxOption="${row.value}" id="controlled-${row.key}" textValue="${row.label}">${row.label}</button>`).join('')}</div></div></main>`,
  })(ComboboxTestApp);
  return ComboboxTestApp;
}

export async function createElementsStory({ client }) {
  function combo(prefix, rows, label, locale = '') {
    return `<vf-combobox${locale ? ' id="' + prefix + '-root" locale="' + locale + '"' : ''}><input id="${prefix}${locale ? '-root' : ''}-input" aria-label="${label}" data-vf-combobox-input><div id="${prefix}${locale ? '-root' : ''}-listbox" aria-label="${label} options" data-vf-combobox-content hidden>${options(prefix, rows)}</div></vf-combobox>`;
  }
  return {
    body: `${before}<fieldset id="combo-fieldset"><legend>Framework selection</legend>${combo('elements', items, 'Framework')}</fieldset>${combo('elements-locale', cities, 'Turkish city', 'tr')}${after}`,
    activate: client
      ? async () => {
          const { defineComboboxElement } = await import('@vyrnforge/elements/combobox');
          defineComboboxElement();
          ready();
        }
      : undefined,
  };
}
