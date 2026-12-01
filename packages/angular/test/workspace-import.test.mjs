// Workspace public module import evidence, not server rendering.
// Preserve the existing named-export and module-shape assertions; rendering tests remain component-owned.
import { test } from 'vitest';
import assert from 'node:assert/strict';

test('Workspace import: accordion', async () => assert.ok((await import('@vyrnforge/angular/accordion')).VfAccordionRootDirective));

test('Workspace import: alert-dialog', async () => assert.ok((await import('@vyrnforge/angular/alert-dialog')).VfAlertDialogRootDirective));

test('Workspace import: app-shell', async () => {const api=await import('@vyrnforge/angular/app-shell'); assert.equal(typeof api.VfAppShellDirective,'function');});

test('Workspace import: carousel', async () => {const api=await import('@vyrnforge/angular/carousel');assert.ok(Object.keys(api).length>0);});

test('Workspace import: color-picker', async () => {const api=await import('@vyrnforge/angular/color-picker');assert.ok(Object.keys(api).length>0);});

test('Workspace import: context-menu', async () => {const api=await import('@vyrnforge/angular/context-menu'); assert.equal(typeof api.VfContextMenuRootDirective,'function');});

test('Workspace import: disclosure', async () => {const api=await import('@vyrnforge/angular/disclosure'); assert.equal(typeof api.VfDisclosureRootDirective,'function');});

test('Workspace import: drawer', async () => assert.ok((await import('@vyrnforge/angular/drawer')).VfDrawerRootDirective));

test('Workspace import: file-uploader', async () => {const api=await import('@vyrnforge/angular/file-uploader');assert.ok(Object.keys(api).length>0);});

test('Workspace import: menu', async () => {const api=await import('@vyrnforge/angular/menu'); assert.equal(typeof api.VfMenuRootDirective,'function');});

test('Workspace import: menubar', async () => {const api=await import('@vyrnforge/angular/menubar'); assert.equal(typeof api.VfMenubarRootDirective,'function');});

test('Workspace import: multi-select', async () => assert.ok((await import('@vyrnforge/angular/multi-select')).VfMultiSelectRootDirective));

test('Workspace import: number-field', async () => {const api=await import('@vyrnforge/angular/number-field');assert.ok(Object.keys(api).length>0);});

test('Workspace import: otp-field', async () => {const api=await import('@vyrnforge/angular/otp-field');assert.ok(Object.keys(api).length>0);});
