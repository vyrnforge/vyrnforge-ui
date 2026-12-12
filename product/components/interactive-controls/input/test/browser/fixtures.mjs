import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { prepareStyles } from '../../../../../../tooling/testing/browser-fixtures.mjs';
import { build } from 'esbuild';

export const browserFixture = {
  component: 'input',
  prepare: async ({ port }) => {
    const root = process.cwd();
    const outDir = path.join(root, 'dist/browser-fixtures/components/input');
    await mkdir(outDir, { recursive: true });

    await prepareStyles({ root, outDir, component: 'input', styles: ['styles/tokens.css','styles/form-controls.css','styles/foundation.css','components/input/input.css'] });

    const fields = `
  <form id="form">
    <label for="editable">Editable</label><input id="editable" data-vf-input name="editable" value="alpha" required>
    <label for="readonly">Readonly</label><input id="readonly" data-vf-input name="readonly" value="kept" readonly>
    <label for="disabled">Disabled</label><input id="disabled" data-vf-input name="disabled" value="omitted" disabled>
    <label for="required">Required</label><input id="required" data-vf-input name="required" required>
    <label for="app-invalid">Application invalid</label><input id="app-invalid" data-vf-input name="app-invalid" aria-invalid="true" value="bad">
    <label for="quantity">Quantity</label><input id="quantity" data-vf-input type="number" name="quantity" value="2" min="0" step="1">
    <label for="starts-on">Starts on</label><input id="starts-on" data-vf-input type="date" name="startsOn" value="2026-10-23">
    <label for="accent">Accent color</label><input id="accent" data-vf-input type="color" name="accent" value="#245edb">
  </form>`;
    const page = (body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="stylesheet" href="./input.css"><title>Input fixture</title><style>body{background:var(--vf-color-surface);color:var(--vf-color-text);}</style></head><body><main><h1>Input fixture</h1>${body}</main></body></html>`;

    if (port === 'web' || port === 'elements') {
      await writeFile(path.join(outDir, `${port}.html`), page(fields));
    }

    if (port === 'react') {
      const { createElement } = await import('react');
      const { renderToString } = await import('react-dom/server');
      const { Input } = await import('@vyrnforge/react/input');
      const input = (id, props = {}) => createElement(Input, { id, name: id, ...props });
      const markup = renderToString(createElement('form', { id: 'form' },
        createElement('label', { htmlFor: 'editable' }, 'Editable'), input('editable', { defaultValue: 'alpha', required: true }),
        createElement('label', { htmlFor: 'readonly' }, 'Readonly'), input('readonly', { defaultValue: 'kept', readOnly: true }),
        createElement('label', { htmlFor: 'disabled' }, 'Disabled'), input('disabled', { defaultValue: 'omitted', disabled: true }),
        createElement('label', { htmlFor: 'required' }, 'Required'), input('required', { required: true }),
        createElement('label', { htmlFor: 'app-invalid' }, 'Application invalid'), input('app-invalid', { 'aria-invalid': true, defaultValue: 'bad' }),
        createElement('label', { htmlFor: 'quantity' }, 'Quantity'), input('quantity', { type: 'number', defaultValue: 2, min: 0, step: 1 }),
        createElement('label', { htmlFor: 'starts-on' }, 'Starts on'), input('starts-on', { type: 'date', name: 'startsOn', defaultValue: '2026-10-23' }),
        createElement('label', { htmlFor: 'accent' }, 'Accent color'), input('accent', { type: 'color', defaultValue: '#245edb' })
      ));
      await writeFile(path.join(outDir, 'react.html'), page(markup));

      await build({
        stdin: {
          resolveDir: root,
          sourcefile: 'react-input-token-audit.ts',
          contents: `
import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Input, Textarea, TextField, ThemeScope, createTheme, renderThemeCss, tokenStyle,
  NumberFieldRoot, NumberFieldInput, PasswordFieldRoot, PasswordFieldInput,
  SearchFieldRoot, SearchFieldInput, ColorPickerRoot, ColorPickerTextInput,
  OTPFieldRoot, OTPFieldInput, ComboboxRoot, ComboboxInput, ComboboxContent,
  NativeSelect, FileInput, Button, Select, ToggleButton, Switch, NumberField, Autocomplete,
  Checkbox, Radio, SegmentedControlRoot, SegmentedControlItem, ToolbarRoot, ToolbarButton } from '@vyrnforge/react';
import '@vyrnforge/web/styles/foundation.css';
const roles = { editor: { radius: '11px', background: '#f2f3f4', borderColor: '#234567',
  valueFont: '400 18px/1.5 monospace', placeholderFont: '400 14px/1.5 monospace' } };
const theme = createTheme({ name: 'input-token-audit', tokens: roles });
const style = document.createElement('style');
style.textContent = renderThemeCss(theme);
document.head.append(style);
const types = ['text','email','password','search','tel','url','number','date','time','datetime-local','month','week','color'];
const props = (name) => ({ 'aria-label': name, 'data-token-audit': name });
const fields = () => [
  ...types.map(type => h(Input, { key: type, type, ...props(type), placeholder: type === 'text' ? 'Hint' : undefined })),
  ...types.map(type => h(TextField, { key: 'field-' + type, type, label: 'Field ' + type, 'data-token-audit': 'field-' + type })),
  h(Textarea, { key:'textarea', ...props('textarea') }),
  h(TextField, { key:'auto', label:'Auto', autosize:true, 'data-token-audit':'auto' }),
  h(NumberFieldRoot, { key:'number' }, h(NumberFieldInput, props('special-number'))),
  h(PasswordFieldRoot, { key:'password' }, h(PasswordFieldInput, props('special-password'))),
  h(SearchFieldRoot, { key:'search' }, h(SearchFieldInput, props('special-search'))),
  h(ColorPickerRoot, { key:'color' }, h(ColorPickerTextInput, props('special-color'))),
  h(OTPFieldRoot, { key:'otp' }, h(OTPFieldInput, props('special-otp'))),
  h(OTPFieldRoot, { key:'otp-continuous' }, h(OTPFieldInput, { ...props('special-otp-continuous'), 'data-vf-otp-field-layout':'continuous' })),
  h(ComboboxRoot, { key:'combo' }, h(ComboboxInput, props('special-combo')), h(ComboboxContent, null)),
  h(NativeSelect, { key:'select', ...props('select') }, h('option', null, 'Option')),
  h(FileInput, { key:'file', ...props('file') }),
  h(Input, { key:'instance', ...props('instance'), style:tokenStyle({ input:{ valueFont:'400 20px/1.5 monospace' } }) })
];
const geometry = (density) => h('section', { 'data-vf-density': density, 'data-geometry': density, style: { display: 'grid', gap: '8px', padding: '8px', background: 'var(--vf-color-surface)', color: 'var(--vf-color-text)' } },
  ...[undefined, 'sm', 'md', 'lg'].map(size => h('div', { key: size || 'auto', 'data-geometry-size': size || 'auto', style: { display: 'flex', alignItems: 'flex-end', flexWrap: 'wrap', gap: '8px' } },
    h(Input, { fieldSize: size, 'aria-label': 'Page', defaultValue: '50', style: { inlineSize: '5rem' } }),
    h(NativeSelect, { fieldSize: size, 'aria-label': 'Items per page' }, h('option', null, '100')),
    h(TextField, { fieldSize: size, label: 'Name', defaultValue: 'Example' }),
    h(Select, { fieldSize: size, label: 'Status', defaultValue: 'active', options: [{ value: 'active', label: 'Active' }, { value: 'paused', label: 'Paused' }] }),
    h(Button, { size, type: 'button' }, 'Apply'),
    h(ToggleButton, { size }, 'Pin'),
    h(Switch, { size, 'aria-label': 'Enabled' }))));
const specializedGeometry = (density) => h('section', {
  'data-vf-density': density, 'data-specialized-geometry': density,
  style: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 'var(--vf-space-sm)', padding: 'var(--vf-space-sm)', background: 'var(--vf-color-surface)', color: 'var(--vf-color-text)' }
},
  h('h2', null, density + ' specialized controls'),
  ...[undefined, 'sm', 'md', 'lg'].map(size => h('div', {
    key: size || 'auto', 'data-specialized-size': size || 'auto',
    style: { display: 'flex', alignItems: 'flex-end', flexWrap: 'wrap', gap: 'var(--vf-space-sm)' }
  },
    h('span', { style: { flexBasis: '100%' } }, size || 'Inherited'),
    h('div', { 'data-specialized-control': 'number', style: { minInlineSize: 0, maxInlineSize: '100%' } },
      h(NumberField, { fieldSize: size, label: 'Quantity', defaultValue: 2, stepControls: 'native' })),
    h('div', { 'data-specialized-control': 'autocomplete', style: { minInlineSize: 0, maxInlineSize: '100%' } },
      h(Autocomplete, { fieldSize: size, label: 'Project', options: ['Atlas', 'Beacon'], toggleLabel: 'Show projects' })),
    h(Textarea, { fieldSize: size, 'aria-label': 'Notes', rows: 3, defaultValue: 'Review notes', style: { maxInlineSize: '100%' } }),
    h(Checkbox, { size, 'aria-label': 'Include archived', defaultChecked: true }),
    h(Radio, { size, 'aria-label': 'Primary option', defaultChecked: true }))),
  h('div', { 'data-specialized-stacked': '' },
    h(NumberField, { label: 'Stacked quantity', defaultValue: 2, stepControls: 'stacked', incrementLabel: 'Increase quantity', decrementLabel: 'Decrease quantity' })),
  h(SegmentedControlRoot, { 'aria-label': 'View', defaultValue: 'list' },
    h(SegmentedControlItem, { value: 'list' }, 'List'), h(SegmentedControlItem, { value: 'table' }, 'Table')),
  h('div', { 'data-specialized-command-row': '', style: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', minInlineSize: 0, gap: 'var(--vf-space-sm)' } },
    h(ToolbarRoot, { 'aria-label': 'Record commands', style: { minInlineSize: 0, maxInlineSize: '100%', flexWrap: 'wrap' } },
      h(ToolbarButton, null, 'Refresh'), h(ToolbarButton, null, 'Export')),
    h(Button, { variant: 'ghost' }, 'Apply')),
  h('div', { 'data-vf-density': 'comfortable', 'data-specialized-nested': '' },
    h(NumberField, { label: 'Nested quantity', defaultValue: 3, stepControls: 'native' }),
    h(Button, null, 'Nested action')));
createRoot(document.querySelector('#audit')).render(h('main', null,
  h(ThemeScope, { id:'central', theme:theme.name }, fields()),
  h(ThemeScope, { id:'local', tokens:roles }, fields()),
  h(Input, { ...props('outside') }), geometry('comfortable'), geometry('compact'),
  specializedGeometry('comfortable'), specializedGeometry('compact')));
`,
        },
        bundle: true, format: 'esm', platform: 'browser',
        outfile: path.join(outDir, 'react-token-audit.js'),
      });
      await writeFile(path.join(outDir, 'react-token-audit.html'), '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>React input tokens</title><link rel="stylesheet" href="./react-token-audit.css"></head><body><div id="audit"></div><script type="module" src="./react-token-audit.js"></script></body></html>');

      const profileBuild = await build({
        stdin: {
          resolveDir: root,
          sourcefile: 'react-profile-client.tsx',
          contents: `import{createElement}from'react';import{createRoot}from'react-dom/client';import{Example}from'./product/components/interactive-controls/input/examples/profile-edit/react.tsx';const root=document.querySelector('#profile-app');if(!root)throw new Error('Missing #profile-app');createRoot(root).render(createElement(Example));`,
        },
        bundle: true,
        format: 'iife',
        platform: 'browser',
        jsx: 'automatic',
        outdir: outDir,
        write: false,
      });
      const profileJs = profileBuild.outputFiles.find((file) => file.path.endsWith('.js'))?.text;
      const profileCss = profileBuild.outputFiles.find((file) => file.path.endsWith('.css'))?.text ?? '';
      if (!profileJs) throw new Error('Profile fixture client bundle was not generated');
      for (const hook of ['data-vf-input', 'data-vf-textarea', 'data-vf-button']) {
        if (!profileCss.includes(hook)) throw new Error('Missing automatic React browser CSS for ' + hook);
      }
      const safeProfileJs = profileJs.replaceAll('</script', '<\\/script');
      await writeFile(path.join(outDir, 'react-profile.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Profile form fixture</title><style>${profileCss}</style></head><body><main><h1>STD-06 profile form fixture</h1><div id="profile-app"></div></main><script>${safeProfileJs}</script></body></html>`);
    }

    if (port === 'vue') {
      const { createSSRApp, h } = await import('vue');
      const { renderToString } = await import('@vue/server-renderer');
      const { Input } = await import('@vyrnforge/vue/input');
      const input = (id, props = {}) => h(Input, { id, name: id, ...props });
      const markup = await renderToString(createSSRApp({ render: () => h('form', { id: 'form' }, [
        h('label', { for: 'editable' }, 'Editable'), input('editable', { value: 'alpha', required: true }),
        h('label', { for: 'readonly' }, 'Readonly'), input('readonly', { value: 'kept', readonly: true }),
        h('label', { for: 'disabled' }, 'Disabled'), input('disabled', { value: 'omitted', disabled: true }),
        h('label', { for: 'required' }, 'Required'), input('required', { required: true }),
        h('label', { for: 'app-invalid' }, 'Application invalid'), input('app-invalid', { 'aria-invalid': 'true', value: 'bad' }),
        h('label', { for: 'quantity' }, 'Quantity'), input('quantity', { type: 'number', value: 2, min: 0, step: 1 }),
        h('label', { for: 'starts-on' }, 'Starts on'), input('starts-on', { type: 'date', name: 'startsOn', value: '2026-10-23' }),
        h('label', { for: 'accent' }, 'Accent color'), input('accent', { type: 'color', value: '#245edb' })
      ]) }));
      await writeFile(path.join(outDir, 'vue.html'), page(markup));
    }

    if (port === 'angular') {
      await import('@angular/compiler');
      const { Component, provideZonelessChangeDetection } = await import('@angular/core');
      const { bootstrapApplication } = await import('@angular/platform-browser');
      const { renderApplication } = await import('@angular/platform-server');
      const { VfInputDirective } = await import('@vyrnforge/angular/input');
      class App {}
      Component({ selector: 'vf-input-test', standalone: true, imports: [VfInputDirective], template: `<main><h1>Input fixture</h1><form id="form"><label for="editable">Editable</label><input id="editable" vfInput name="editable" value="alpha" required><label for="readonly">Readonly</label><input id="readonly" vfInput name="readonly" value="kept" readonly><label for="disabled">Disabled</label><input id="disabled" vfInput name="disabled" value="omitted" disabled><label for="required">Required</label><input id="required" vfInput name="required" required><label for="app-invalid">Application invalid</label><input id="app-invalid" vfInput name="app-invalid" aria-invalid="true" value="bad"><label for="quantity">Quantity</label><input id="quantity" vfInput type="number" name="quantity" value="2" min="0" step="1"><label for="starts-on">Starts on</label><input id="starts-on" vfInput type="date" name="startsOn" value="2026-10-23"><label for="accent">Accent color</label><input id="accent" vfInput type="color" name="accent" value="#245edb"></form></main>` })(App);
      const html = await renderApplication((context) => bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] }, context), { document: '<!doctype html><html lang="en"><head><title>Input fixture</title><link rel="stylesheet" href="./input.css"><style>body{background:var(--vf-color-surface);color:var(--vf-color-text);}</style></head><body><vf-input-test></vf-input-test></body></html>' });
      await writeFile(path.join(outDir, 'angular.html'), html);
    }
  },
};
