import { test } from 'vitest';
import { readSsrOpeningTags } from '../../../../../product/_test-support/ssr/markup.mjs';
import { assertSsrAttributes, requireSsrElement } from '../../../../../product/_test-support/ssr/assert-elements.mjs';
import assert from 'node:assert/strict';
import '@angular/compiler';
import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { renderApplication } from '@angular/platform-server';
import {
  VfComboboxContentDirective,
  VfComboboxInputDirective,
  VfComboboxOptionDirective,
  VfComboboxRootDirective,
} from '@vyrnforge/angular/combobox';

const imports = [
  VfComboboxRootDirective,
  VfComboboxInputDirective,
  VfComboboxContentDirective,
  VfComboboxOptionDirective,
];

class ExplicitIdApp {}
Component({
  selector: 'vf-combobox-explicit-id-test',
  standalone: true,
  imports,
  template: `
    <div vfComboboxRoot id="framework-combobox" defaultValue="React">
      <input vfComboboxInput aria-label="Framework">
      <div vfComboboxContent>
        <button vfComboboxOption="React">React</button>
        <button vfComboboxOption="Vue">Vue</button>
      </div>
    </div>
  `,
})(ExplicitIdApp);

class GeneratedIdApp {}
Component({
  selector: 'vf-combobox-generated-id-test',
  standalone: true,
  imports,
  template: `
    <div vfComboboxRoot>
      <input vfComboboxInput aria-label="First framework">
      <div vfComboboxContent><button vfComboboxOption="React">React</button></div>
    </div>
    <div vfComboboxRoot>
      <input vfComboboxInput aria-label="Second framework">
      <div vfComboboxContent><button vfComboboxOption="Vue">Vue</button></div>
    </div>
  `,
})(GeneratedIdApp);

function assertRelationships(elements, rootId) {
  const byId = (id) => requireSsrElement(elements, { attributes: { id } }, id);
  const root = byId(rootId);
  assert.equal(root.tag, 'DIV');
  assertSsrAttributes(root, { 'data-vf-combobox-root': true }, rootId);
  const input = byId(rootId + '-input');
  assert.equal(input.tag, 'INPUT');
  assertSsrAttributes(input, { role: 'combobox', 'aria-controls': rootId + '-listbox' }, rootId + ' input');
  const listbox = byId(rootId + '-listbox');
  assert.equal(listbox.tag, 'DIV');
  assertSsrAttributes(listbox, { role: 'listbox', 'aria-labelledby': rootId + '-input' }, rootId + ' listbox');
  const option = byId(rootId + '-listbox-option-1');
  assert.equal(option.tag, 'BUTTON');
  assertSsrAttributes(option, { role: 'option', 'data-vf-combobox-option': true }, rootId + ' first option');
}

async function render(component, selector) {
  return renderApplication(
    (context) => bootstrapApplication(component, { providers: [provideZonelessChangeDetection()] }, context),
    { document: `<!doctype html><html><body><${selector}></${selector}></body></html>` },
  );
}

test('Angular Combobox preserves an explicit root id across owned relationships', async () => {
  const html = await render(ExplicitIdApp, 'vf-combobox-explicit-id-test');
  assertRelationships(readSsrOpeningTags(html), 'framework-combobox');
});

test('Angular Combobox generates unique deterministic relationship ids per application', async () => {
  const firstHtml = await render(GeneratedIdApp, 'vf-combobox-generated-id-test');
  const secondHtml = await render(GeneratedIdApp, 'vf-combobox-generated-id-test');

  const roots = (elements) => elements
    .filter(({ attributes }) => attributes.has('data-vf-combobox-root'))
    .map(({ attributes }) => attributes.get('id'));
  const first = readSsrOpeningTags(firstHtml);
  const second = readSsrOpeningTags(secondHtml);
  const firstIds = roots(first);
  const secondIds = roots(second);

  assert.equal(firstIds.length, 2);
  assert.ok(firstIds.every(Boolean));
  assert.notEqual(firstIds[0], firstIds[1]);
  assert.deepEqual(firstIds, secondIds);

  for (const rootId of firstIds) {
    assertRelationships(first, rootId);
    assertRelationships(second, rootId);
  }
});
