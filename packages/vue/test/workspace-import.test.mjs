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

test('Workspace import: pagination', async () => {const api=await import('@vyrnforge/vue/pagination');assert.ok(Object.keys(api).length>0);});

test('Workspace import: password-field', async () => {const api=await import('@vyrnforge/vue/password-field');assert.ok(Object.keys(api).length>0);});

test('Workspace import: popover', async () => assert.ok((await import('@vyrnforge/vue/popover')).PopoverRoot));

test('Workspace import: preview-card', async () => assert.ok((await import('@vyrnforge/vue/preview-card')).PreviewCardRoot));

test('Workspace import: range-slider', async () => assert.ok((await import('@vyrnforge/vue/range-slider')).RangeSliderRoot));

test('Workspace import: rating', async () => assert.ok((await import('@vyrnforge/vue/rating')).RatingRoot));

test('Workspace import: search-field', async () => {const api=await import('@vyrnforge/vue/search-field');assert.ok(Object.keys(api).length>0);});

test('Workspace import: segmented-control', async () => assert.ok((await import('@vyrnforge/vue/segmented-control')).SegmentedControlRoot));

test('Workspace import: select', async () => assert.ok((await import('@vyrnforge/vue/select')).SelectRoot));

test('Workspace import: side-nav', async () => {const api=await import('@vyrnforge/vue/side-nav'); assert.equal(typeof api.SideNav,'object');});

test('Workspace import: split-button', async () => {const api=await import('@vyrnforge/vue/split-button'); assert.equal(typeof api.SplitButtonRoot,'object');});

test('Workspace import: split-panel', async () => {const api=await import('@vyrnforge/vue/split-panel');assert.ok(Object.keys(api).length>0);});

test('Workspace import: tag-group', async () => assert.ok((await import('@vyrnforge/vue/tag-group')).TagGroupRoot));

test('Workspace import: toggle-group', async () => assert.ok((await import('@vyrnforge/vue/toggle-group')).ToggleGroupRoot));

test('Workspace import: toolbar', async () => {const api=await import('@vyrnforge/vue/toolbar'); assert.equal(typeof api.ToolbarRoot,'object');});

test('Workspace import: tooltip', async () => assert.ok((await import('@vyrnforge/vue/tooltip')).TooltipRoot));
