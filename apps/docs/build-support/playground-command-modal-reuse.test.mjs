import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolveStudioConfiguration } from './studio-configuration.mjs';

const configuration = path => JSON.parse(readFileSync(new URL('../../../'+path,import.meta.url),'utf8')).configuration;

it('preserves owner-specific modal decision and command capability differences', () => {
  const alert=configuration('product/components/composite-widgets/transient-surfaces/alert-dialog/docs/studio.json');
  expect(resolveStudioConfiguration(alert).fields.find(field=>field.key==='title').default).toBe('Review this decision');
  expect(resolveStudioConfiguration(alert).fields.some(field=>field.key==='backdropDismiss')).toBe(false);
  const menu=resolveStudioConfiguration(configuration('product/components/composite-widgets/commands-actions/menu/docs/studio.json'));
  const menubar=resolveStudioConfiguration(configuration('product/components/composite-widgets/commands-actions/menubar/docs/studio.json'));
  const context=resolveStudioConfiguration(configuration('product/components/composite-widgets/commands-actions/context-menu/docs/studio.json'));
  expect(menu.fields.find(field=>field.key==='shortcuts')).toMatchObject({kind:'boolean',default:false});
  expect(menu.fields.find(field=>field.key==='shortcuts')).toEqual(menubar.fields.find(field=>field.key==='shortcuts'));
  expect(menu.fields.find(field=>field.key==='shortcuts')).toEqual(context.fields.find(field=>field.key==='shortcuts'));
  expect(resolveStudioConfiguration(configuration('product/components/composite-widgets/commands-actions/toolbar/docs/studio.json')).fields.some(field=>field.key==='shortcuts')).toBe(false);
  expect(resolveStudioConfiguration(configuration('product/components/composite-widgets/commands-actions/toolbar/docs/studio.json')).fields.some(field=>field.key==='disabledArchive')).toBe(false);
});
