// Workspace public module import evidence, not server rendering.
// Keep per-entrypoint assertions and component-owned rendering tests separate.
import { test } from 'vitest';
import assert from 'node:assert/strict';

test('Workspace import: accordion', async () => {
  const api = await import('@vyrnforge/angular/accordion');
  assert.ok(api.VfAccordionRootDirective);
});

test('Workspace import: alert-dialog', async () => {
  const api = await import('@vyrnforge/angular/alert-dialog');
  assert.ok(api.VfAlertDialogRootDirective);
});

test('Workspace import: app-shell', async () => {
  const api = await import('@vyrnforge/angular/app-shell');
  assert.equal(typeof api.VfAppShellDirective, 'function');
});

test('Workspace import: carousel', async () => {
  const api = await import('@vyrnforge/angular/carousel');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: color-picker', async () => {
  const api = await import('@vyrnforge/angular/color-picker');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: context-menu', async () => {
  const api = await import('@vyrnforge/angular/context-menu');
  assert.equal(typeof api.VfContextMenuRootDirective, 'function');
});

test('Workspace import: disclosure', async () => {
  const api = await import('@vyrnforge/angular/disclosure');
  assert.equal(typeof api.VfDisclosureRootDirective, 'function');
});

test('Workspace import: drawer', async () => {
  const api = await import('@vyrnforge/angular/drawer');
  assert.ok(api.VfDrawerRootDirective);
});

test('Workspace import: file-uploader', async () => {
  const api = await import('@vyrnforge/angular/file-uploader');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: menu', async () => {
  const api = await import('@vyrnforge/angular/menu');
  assert.equal(typeof api.VfMenuRootDirective, 'function');
});

test('Workspace import: menubar', async () => {
  const api = await import('@vyrnforge/angular/menubar');
  assert.equal(typeof api.VfMenubarRootDirective, 'function');
});

test('Workspace import: multi-select', async () => {
  const api = await import('@vyrnforge/angular/multi-select');
  assert.ok(api.VfMultiSelectRootDirective);
});

test('Workspace import: number-field', async () => {
  const api = await import('@vyrnforge/angular/number-field');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: otp-field', async () => {
  const api = await import('@vyrnforge/angular/otp-field');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: pagination', async () => {
  const api = await import('@vyrnforge/angular/pagination');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: password-field', async () => {
  const api = await import('@vyrnforge/angular/password-field');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: popover', async () => {
  const api = await import('@vyrnforge/angular/popover');
  assert.ok(api.VfPopoverRootDirective);
});

test('Workspace import: preview-card', async () => {
  const api = await import('@vyrnforge/angular/preview-card');
  assert.ok(api.VfPreviewCardRootDirective);
});

test('Workspace import: range-slider', async () => {
  const api = await import('@vyrnforge/angular/range-slider');
  assert.ok(api.VfRangeSliderRootDirective);
});

test('Workspace import: rating', async () => {
  const api = await import('@vyrnforge/angular/rating');
  assert.ok(api.VfRatingRootDirective);
});

test('Workspace import: search-field', async () => {
  const api = await import('@vyrnforge/angular/search-field');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: segmented-control', async () => {
  const api = await import('@vyrnforge/angular/segmented-control');
  assert.ok(api.VfSegmentedControlRootDirective);
});

test('Workspace import: select', async () => {
  const api = await import('@vyrnforge/angular/select');
  assert.ok(api.VfSelectRootDirective);
});

test('Workspace import: side-nav', async () => {
  const api = await import('@vyrnforge/angular/side-nav');
  assert.equal(typeof api.VfSideNavDirective, 'function');
});

test('Workspace import: split-button', async () => {
  const api = await import('@vyrnforge/angular/split-button');
  assert.equal(typeof api.VfSplitButtonRootDirective, 'function');
});

test('Workspace import: split-panel', async () => {
  const api = await import('@vyrnforge/angular/split-panel');
  assert.ok(Object.keys(api).length > 0);
});

test('Workspace import: tag-group', async () => {
  const api = await import('@vyrnforge/angular/tag-group');
  assert.ok(api.VfTagGroupRootDirective);
});

test('Workspace import: toggle-group', async () => {
  const api = await import('@vyrnforge/angular/toggle-group');
  assert.ok(api.VfToggleGroupRootDirective);
});

test('Workspace import: toolbar', async () => {
  const api = await import('@vyrnforge/angular/toolbar');
  assert.equal(typeof api.VfToolbarRootDirective, 'function');
});

test('Workspace import: tooltip', async () => {
  const api = await import('@vyrnforge/angular/tooltip');
  assert.ok(api.VfTooltipRootDirective);
});
