// Workspace public module import evidence, not server rendering.
// Keep per-entrypoint assertions and component-owned rendering tests separate.
import { test } from 'vitest';
import assert from 'node:assert/strict';

test('Workspace import: accordion', async () => {
  const api = await import('@vyrnforge/vue/accordion');
  assert.ok(api.AccordionRoot);
});

test('Workspace import: alert-dialog', async () => {
  const api = await import('@vyrnforge/vue/alert-dialog');
  assert.ok(api.AlertDialogRoot);
});

test('Workspace import: app-shell', async () => {
  const api = await import('@vyrnforge/vue/app-shell');
  assert.equal(typeof api.AppShell, 'object');
});

test('Workspace import: carousel', async () => {
  const api = await import('@vyrnforge/vue/carousel');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: color-picker', async () => {
  const api = await import('@vyrnforge/vue/color-picker');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: combobox', async () => {
  const api = await import('@vyrnforge/vue/combobox');
  assert.ok(api.ComboboxRoot);
});

test('Workspace import: context-menu', async () => {
  const api = await import('@vyrnforge/vue/context-menu');
  assert.equal(typeof api.ContextMenuRoot, 'object');
});

test('Workspace import: disclosure', async () => {
  const api = await import('@vyrnforge/vue/disclosure');
  assert.ok(api.DisclosureRoot);
});

test('Workspace import: drawer', async () => {
  const api = await import('@vyrnforge/vue/drawer');
  assert.ok(api.DrawerRoot);
});

test('Workspace import: file-uploader', async () => {
  const api = await import('@vyrnforge/vue/file-uploader');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: menu', async () => {
  const api = await import('@vyrnforge/vue/menu');
  assert.equal(typeof api.MenuRoot, 'object');
});

test('Workspace import: menubar', async () => {
  const api = await import('@vyrnforge/vue/menubar');
  assert.equal(typeof api.MenubarRoot, 'object');
});

test('Workspace import: multi-select', async () => {
  const api = await import('@vyrnforge/vue/multi-select');
  assert.ok(api.MultiSelectRoot);
});

test('Workspace import: number-field', async () => {
  const api = await import('@vyrnforge/vue/number-field');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: otp-field', async () => {
  const api = await import('@vyrnforge/vue/otp-field');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: pagination', async () => {
  const api = await import('@vyrnforge/vue/pagination');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: password-field', async () => {
  const api = await import('@vyrnforge/vue/password-field');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: popover', async () => {
  const api = await import('@vyrnforge/vue/popover');
  assert.ok(api.PopoverRoot);
});

test('Workspace import: preview-card', async () => {
  const api = await import('@vyrnforge/vue/preview-card');
  assert.ok(api.PreviewCardRoot);
});

test('Workspace import: range-slider', async () => {
  const api = await import('@vyrnforge/vue/range-slider');
  assert.ok(api.RangeSliderRoot);
});

test('Workspace import: rating', async () => {
  const api = await import('@vyrnforge/vue/rating');
  assert.ok(api.RatingRoot);
});

test('Workspace import: search-field', async () => {
  const api = await import('@vyrnforge/vue/search-field');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: segmented-control', async () => {
  const api = await import('@vyrnforge/vue/segmented-control');
  assert.ok(api.SegmentedControlRoot);
});

test('Workspace import: select', async () => {
  const api = await import('@vyrnforge/vue/select');
  assert.ok(api.SelectRoot);
});

test('Workspace import: side-nav', async () => {
  const api = await import('@vyrnforge/vue/side-nav');
  assert.equal(typeof api.SideNav, 'object');
});

test('Workspace import: split-button', async () => {
  const api = await import('@vyrnforge/vue/split-button');
  assert.equal(typeof api.SplitButtonRoot, 'object');
});

test('Workspace import: split-panel', async () => {
  const api = await import('@vyrnforge/vue/split-panel');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: tag-group', async () => {
  const api = await import('@vyrnforge/vue/tag-group');
  assert.ok(api.TagGroupRoot);
});

test('Workspace import: toggle-group', async () => {
  const api = await import('@vyrnforge/vue/toggle-group');
  assert.ok(api.ToggleGroupRoot);
});

test('Workspace import: toolbar', async () => {
  const api = await import('@vyrnforge/vue/toolbar');
  assert.equal(typeof api.ToolbarRoot, 'object');
});

test('Workspace import: tooltip', async () => {
  const api = await import('@vyrnforge/vue/tooltip');
  assert.ok(api.TooltipRoot);
});
