// Workspace public module import evidence, not server rendering.
// Preserve the existing named-export and module-shape assertions; rendering tests remain component-owned.
import { test } from 'vitest';
import assert from 'node:assert/strict';

test('Workspace import: accordion', async () => assert.ok((await import('@vyrnforge/react/accordion')).AccordionRoot));

test('Workspace import: app-shell', async () => {const api=await import('@vyrnforge/react/app-shell'); assert.equal(typeof api.AppShell,'object');});

test('Workspace import: carousel', async () => {const api=await import('@vyrnforge/react/carousel');assert.ok(Object.keys(api).length>0);});

test('Workspace import: color-picker', async () => {const api=await import('@vyrnforge/react/color-picker');assert.ok(Object.keys(api).length>0);});

test('Workspace import: context-menu', async () => {const api=await import('@vyrnforge/react/context-menu'); assert.equal(typeof api.ContextMenuRoot,'function');});

test('Workspace import: disclosure', async () => {const api=await import('@vyrnforge/react/disclosure'); assert.equal(typeof api.DisclosureRoot,'object');});

test('Workspace import: file-uploader', async () => {const api=await import('@vyrnforge/react/file-uploader');assert.ok(Object.keys(api).length>0);});

test('Workspace import: menu', async () => {const api=await import('@vyrnforge/react/menu'); assert.equal(typeof api.MenuRoot,'function');});

test('Workspace import: menubar', async () => {const api=await import('@vyrnforge/react/menubar'); assert.equal(typeof api.MenubarRoot,'object');});

test('Workspace import: multi-select', async () => assert.ok((await import('@vyrnforge/react/multi-select')).MultiSelectRoot));

test('Workspace import: otp-field', async () => {const api=await import('@vyrnforge/react/otp-field');assert.ok(Object.keys(api).length>0);});

test('Workspace import: pagination', async () => {const api=await import('@vyrnforge/react/pagination');assert.ok(Object.keys(api).length>0);});

test('Workspace import: password-field', async () => {const api=await import('@vyrnforge/react/password-field');assert.ok(Object.keys(api).length>0);});

test('Workspace import: popover', async () => assert.ok((await import('@vyrnforge/react/popover')).PopoverRoot));
