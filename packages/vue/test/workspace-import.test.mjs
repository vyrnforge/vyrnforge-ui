// Workspace public module import evidence, not server rendering.
// Preserve the existing named-export and module-shape assertions; rendering tests remain component-owned.
import { test } from 'vitest';
import assert from 'node:assert/strict';

test('Workspace import: accordion', async () => assert.ok((await import('@vyrnforge/vue/accordion')).AccordionRoot));

test('Workspace import: alert-dialog', async () => assert.ok((await import('@vyrnforge/vue/alert-dialog')).AlertDialogRoot));

test('Workspace import: app-shell', async () => {const api=await import('@vyrnforge/vue/app-shell'); assert.equal(typeof api.AppShell,'object');});

test('Workspace import: carousel', async () => {const api=await import('@vyrnforge/vue/carousel');assert.ok(Object.keys(api).length>0);});

test('Workspace import: color-picker', async () => {const api=await import('@vyrnforge/vue/color-picker');assert.ok(Object.keys(api).length>0);});

test('Workspace import: combobox', async () => assert.ok((await import('@vyrnforge/vue/combobox')).ComboboxRoot));

test('Workspace import: context-menu', async () => {const api=await import('@vyrnforge/vue/context-menu'); assert.equal(typeof api.ContextMenuRoot,'object');});

test('Workspace import: disclosure', async () => {const api=await import('@vyrnforge/vue/disclosure'); assert.ok(api.DisclosureRoot);});

test('Workspace import: drawer', async () => assert.ok((await import('@vyrnforge/vue/drawer')).DrawerRoot));

test('Workspace import: file-uploader', async () => {const api=await import('@vyrnforge/vue/file-uploader');assert.ok(Object.keys(api).length>0);});

test('Workspace import: menu', async () => {const api=await import('@vyrnforge/vue/menu'); assert.equal(typeof api.MenuRoot,'object');});

test('Workspace import: menubar', async () => {const api=await import('@vyrnforge/vue/menubar'); assert.equal(typeof api.MenubarRoot,'object');});

test('Workspace import: multi-select', async () => assert.ok((await import('@vyrnforge/vue/multi-select')).MultiSelectRoot));

test('Workspace import: number-field', async () => {const api=await import('@vyrnforge/vue/number-field');assert.ok(Object.keys(api).length>0);});

test('Workspace import: otp-field', async () => {const api=await import('@vyrnforge/vue/otp-field');assert.ok(Object.keys(api).length>0);});
