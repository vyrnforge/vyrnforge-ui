// Workspace public module import evidence, not server rendering.
// Keep per-entrypoint assertions and component-owned rendering tests separate.
import { test } from 'vitest';
import assert from 'node:assert/strict';

test('Workspace import: accordion', async () => {
  const api = await import('@vyrnforge/react/accordion');
  assert.ok(api.AccordionRoot);
});

test('Workspace import: app-shell', async () => {
  const api = await import('@vyrnforge/react/app-shell');
  assert.equal(typeof api.AppShell, 'object');
});

test('Workspace import: carousel', async () => {
  const api = await import('@vyrnforge/react/carousel');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: color-picker', async () => {
  const api = await import('@vyrnforge/react/color-picker');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: context-menu', async () => {
  const api = await import('@vyrnforge/react/context-menu');
  assert.equal(typeof api.ContextMenuRoot, 'function');
});

test('Workspace import: disclosure', async () => {
  const api = await import('@vyrnforge/react/disclosure');
  assert.equal(typeof api.DisclosureRoot, 'object');
});

test('Workspace import: file-uploader', async () => {
  const api = await import('@vyrnforge/react/file-uploader');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: menu', async () => {
  const api = await import('@vyrnforge/react/menu');
  assert.equal(typeof api.MenuRoot, 'function');
});

test('Workspace import: menubar', async () => {
  const api = await import('@vyrnforge/react/menubar');
  assert.equal(typeof api.MenubarRoot, 'object');
});

test('Workspace import: multi-select', async () => {
  const api = await import('@vyrnforge/react/multi-select');
  assert.ok(api.MultiSelectRoot);
});

test('Workspace import: otp-field', async () => {
  const api = await import('@vyrnforge/react/otp-field');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: pagination', async () => {
  const api = await import('@vyrnforge/react/pagination');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: password-field', async () => {
  const api = await import('@vyrnforge/react/password-field');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: popover', async () => {
  const api = await import('@vyrnforge/react/popover');
  assert.ok(api.PopoverRoot);
});

test('Workspace import: preview-card', async () => {
  const api = await import('@vyrnforge/react/preview-card');
  assert.ok(api.PreviewCardRoot);
});

test('Workspace import: range-slider', async () => {
  const api = await import('@vyrnforge/react/range-slider');
  assert.ok(api.RangeSliderRoot);
});

test('Workspace import: search-field', async () => {
  const api = await import('@vyrnforge/react/search-field');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: segmented-control', async () => {
  const api = await import('@vyrnforge/react/segmented-control');
  assert.ok(api.SegmentedControlRoot);
});

test('Workspace import: side-nav', async () => {
  const api = await import('@vyrnforge/react/side-nav');
  assert.equal(typeof api.SideNav, 'object');
});

test('Workspace import: split-button', async () => {
  const api = await import('@vyrnforge/react/split-button');
  assert.equal(typeof api.SplitButtonRoot, 'object');
});

test('Workspace import: split-panel', async () => {
  const api = await import('@vyrnforge/react/split-panel');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: tag-group', async () => {
  const api = await import('@vyrnforge/react/tag-group');
  assert.ok(api.TagGroupRoot);
});

test('Workspace import: toggle-group', async () => {
  const api = await import('@vyrnforge/react/toggle-group');
  assert.ok(api.ToggleGroupRoot);
});

test('Workspace import: toolbar', async () => {
  const api = await import('@vyrnforge/react/toolbar');
  assert.equal(typeof api.ToolbarRoot, 'object');
});

test('Workspace import: tooltip', async () => {
  const api = await import('@vyrnforge/react/tooltip');
  assert.ok(api.TooltipRoot);
});
