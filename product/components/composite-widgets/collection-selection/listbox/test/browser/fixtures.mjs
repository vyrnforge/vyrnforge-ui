const single = [
  { key: 'one', value: 'one', label: 'One' },
  { key: 'disabled', value: 'disabled', label: 'Disabled', disabled: true },
  { key: 'three', value: 'three', label: 'Three' },
  { key: 'banana', value: 'banana', label: 'Banana' },
];
const multiple = [single[0], single[2]];
const initialMembership = ['one', '', 'one', 'not-loaded'];
const before = '<button id="before" type="button">Before</button>';
const after = '<button id="after" type="button">After</button>';
function options(prefix, rows, enhanced = false) {
  return rows
    .map(
      (row) =>
        `<div id="${prefix}-${row.key}" ${enhanced ? '' : 'role="option" tabindex="' + (row.disabled ? -1 : 0) + '"'} data-vf-listbox-option value="${row.value}" data-vf-text-value="${row.label}" aria-selected="${row.key === 'one'}"${row.disabled ? ' aria-disabled="true"' : ''}>${row.label}</div>`,
    )
    .join('');
}
function ready() {
  document.body.dataset.listboxReady = 'true';
}
function rejected(value) {
  document.body.dataset.listboxRequest = Array.isArray(value) ? value.join(',') : value;
  document.body.dataset.listboxCount = String(Number(document.body.dataset.listboxCount ?? 0) + 1);
}
function mutateRequest(value) {
  document.body.dataset.mutableListboxRequest = JSON.stringify(value);
  document.body.dataset.mutableListboxCount = String(Number(document.body.dataset.mutableListboxCount ?? 0) + 1);
  if (Array.isArray(value)) value.splice(0, value.length);
}
function finishLoadingButton(h, onClick) {
  return h('button', { id: 'finish-listbox-loading', type: 'button', hidden: true, onClick });
}
const web = `${before}<div id="web-list" role="listbox" aria-label="Choose an item" data-vf-listbox-root>${options('web', single)}</div><div id="web-multi" role="listbox" aria-label="Choose several" aria-multiselectable="true" data-vf-listbox-root>${options('web-multi', multiple)}</div>${after}`;

export const browserFixture = {
  component: 'listbox',
  title: 'Listbox browser fixture',
  heading: 'Listbox browser fixture',
  ports: {
    web: { body: web },
    react: { story: 'createReactStory' },
    vue: { story: 'createVueStory' },
    angular: { story: 'createAngularStory', selector: 'vf-listbox-test' },
    elements: { story: 'createElementsStory' },
  },
};

export async function createReactStory() {
  const { createElement: h, Fragment, useEffect, useState } = await import('react');
  const { ListboxRoot, ListboxOption } = await import('@vyrnforge/react/listbox');
  function App() {
    useEffect(ready, []);
    const [mutableDefault] = useState(() => [...initialMembership]);
    const [revision, setRevision] = useState(0);
    const [loading, setLoading] = useState(true);
    const rows = (prefix, options) =>
      options.map((row) =>
        h(
          ListboxOption,
          { key: row.key, id: `${prefix}-${row.key}`, value: row.value, textValue: row.label, disabled: row.disabled },
          row.label,
        ),
      );
    return h(
      Fragment,
      null,
      h('button', { id: 'before', type: 'button' }, 'Before'),
      h(
        ListboxRoot,
        { id: 'react-list', 'aria-label': 'Choose an item', defaultValue: 'one' },
        ...rows('react', single),
      ),
      h(
        ListboxRoot,
        { id: 'react-multi', 'aria-label': 'Choose several', selectionMode: 'multiple', defaultValue: ['one'] },
        ...rows('react-multi', multiple),
      ),
      h(
        ListboxRoot,
        { id: 'controlled', 'aria-label': 'Controlled items', value: 'one', onValueChange: rejected },
        ...rows('controlled', multiple),
      ),
      h(
        ListboxRoot,
        { id: 'empty', 'aria-label': 'Loading items', 'aria-busy': loading || undefined },
        ...(loading ? [] : rows('loaded', multiple)),
      ),
      finishLoadingButton(h, () => setLoading(false)),
      h('p', { id: 'empty-status', role: 'status' }, 'No archived items'),
      h('button', { id: 'after', type: 'button' }, 'After'),
      h(
        'button',
        {
          id: 'mutate-listbox-default',
          type: 'button',
          hidden: true,
          'data-revision': revision,
          onClick: () => {
            mutableDefault.push('three');
            setRevision((value) => value + 1);
          },
        },
        'Mutate default',
      ),
      h(
        ListboxRoot,
        {
          id: 'mutable-listbox',
          'aria-label': 'Mutable default probe',
          selectionMode: 'multiple',
          defaultValue: mutableDefault,
          onValueChange: mutateRequest,
        },
        ...rows('mutable', multiple),
      ),
    );
  }
  return h(App);
}

export async function createVueStory() {
  const { createSSRApp, h, onMounted, reactive, ref } = await import('vue');
  const { ListboxRoot, ListboxOption } = await import('@vyrnforge/vue/listbox');
  return createSSRApp({
    setup() {
      onMounted(ready);
      const mutableDefault = reactive([...initialMembership]);
      const loading = ref(true);
      const rows = (prefix, options) =>
        options.map((row) =>
          h(
            ListboxOption,
            {
              key: row.key,
              id: `${prefix}-${row.key}`,
              value: row.value,
              textValue: row.label,
              disabled: row.disabled,
            },
            () => row.label,
          ),
        );
      return () =>
        h('div', [
          h('button', { id: 'before', type: 'button' }, 'Before'),
          h(ListboxRoot, { id: 'vue-list', 'aria-label': 'Choose an item', defaultValue: 'one' }, () =>
            rows('vue', single),
          ),
          h(
            ListboxRoot,
            { id: 'vue-multi', 'aria-label': 'Choose several', selectionMode: 'multiple', defaultValue: ['one'] },
            () => rows('vue-multi', multiple),
          ),
          h(
            ListboxRoot,
            { id: 'controlled', 'aria-label': 'Controlled items', value: 'one', 'onUpdate:value': rejected },
            () => rows('controlled', multiple),
          ),
          h(
            ListboxRoot,
            {
              id: 'empty',
              'aria-label': 'Loading items',
              'aria-busy': loading.value || undefined,
            },
            () => (loading.value ? [] : rows('loaded', multiple)),
          ),
          finishLoadingButton(h, () => (loading.value = false)),
          h('p', { id: 'empty-status', role: 'status' }, 'No archived items'),
          h('button', { id: 'after', type: 'button' }, 'After'),
          h(
            'button',
            {
              id: 'mutate-listbox-default',
              type: 'button',
              hidden: true,
              'data-revision': mutableDefault.length - initialMembership.length,
              onClick: () => mutableDefault.push('three'),
            },
            'Mutate default',
          ),
          h(
            ListboxRoot,
            {
              id: 'mutable-listbox',
              'aria-label': 'Mutable default probe',
              selectionMode: 'multiple',
              defaultValue: mutableDefault,
              'onUpdate:value': mutateRequest,
            },
            () => rows('mutable', multiple),
          ),
        ]);
    },
  });
}

export async function createAngularStory() {
  await import('@angular/compiler');
  const { Component, afterNextRender, signal } = await import('@angular/core');
  const { VfListboxRootDirective, VfListboxOptionDirective } = await import('@vyrnforge/angular/listbox');
  class ListboxTestApp {
    probeMounted = signal(false);
    probeDefault = signal('one');
    probeRequests = signal(0);
    mutableDefault = [...initialMembership];
    initialMembership = initialMembership;
    loading = signal(true);
    mutateRequest = mutateRequest;
    constructor() {
      afterNextRender(ready);
    }
    rejected = rejected;
  }
  const rows = (prefix, options) =>
    options
      .map(
        (row) =>
          `<div vfListboxOption="${row.value}" id="${prefix}-${row.key}" textValue="${row.label}" [disabled]="${!!row.disabled}">${row.label}</div>`,
      )
      .join('');
  Component({
    selector: 'vf-listbox-test',
    standalone: true,
    imports: [VfListboxRootDirective, VfListboxOptionDirective],
    template: `<main><h1>Listbox browser fixture</h1>${before}<div vfListboxRoot id="angular-list" aria-label="Choose an item" defaultValue="one">${rows('angular', single)}</div><div vfListboxRoot id="angular-multi" aria-label="Choose several" selectionMode="multiple" defaultValue="one">${rows('angular-multi', multiple)}</div><div vfListboxRoot id="controlled" aria-label="Controlled items" value="one" (valueChange)="rejected($event)">${rows('controlled', multiple)}</div><div vfListboxRoot id="empty" aria-label="Loading items" [attr.aria-busy]="loading() || null">@if (!loading()) {${rows('loaded', multiple)}}</div><button id="finish-listbox-loading" type="button" hidden (click)="loading.set(false)"></button><p id="empty-status" role="status">No archived items</p>${after}<button id="mount-default-probe" type="button" hidden (click)="probeMounted.set(true)">Mount default probe</button><button id="change-default-probe" type="button" hidden [attr.data-default]="probeDefault()" [attr.data-requests]="probeRequests()" (click)="probeDefault.set('three')">Change default probe</button>@if (probeMounted()) {<div vfListboxRoot id="default-probe" aria-label="Default probe" [defaultValue]="probeDefault()" (valueChange)="probeRequests.set(probeRequests() + 1)">${rows('probe', single)}</div>}<button id="mutate-listbox-default" type="button" hidden [attr.data-revision]="mutableDefault.length - initialMembership.length" (click)="mutableDefault.push('three')">Mutate default</button><div vfListboxRoot id="mutable-listbox" aria-label="Mutable default probe" selectionMode="multiple" [defaultValue]="mutableDefault" (valueChange)="mutateRequest($event)">${rows('mutable', multiple)}</div></main>`,
  })(ListboxTestApp);
  return ListboxTestApp;
}

export async function createElementsStory({ client }) {
  return {
    body: `${before}<vf-listbox id="elements-list" aria-label="Choose an item">${options('elements', single, true)}</vf-listbox><vf-listbox id="elements-multi" aria-label="Choose several" selection-mode="multiple">${options('elements-multi', multiple, true)}</vf-listbox><vf-listbox id="empty" aria-label="Loading items" aria-busy="true"></vf-listbox><button id="finish-listbox-loading" type="button" hidden></button><p id="empty-status" role="status">No archived items</p>${after}`,
    activate: client
      ? async () => {
          const { defineListboxElement } = await import('@vyrnforge/elements/listbox');
          defineListboxElement();
          document.getElementById('finish-listbox-loading').addEventListener('click', () => {
            const root = document.getElementById('empty');
            root.innerHTML = options('loaded', multiple, true);
            root.removeAttribute('aria-busy');
          });
          ready();
        }
      : undefined,
  };
}
