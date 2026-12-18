import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolveStudioConfiguration } from './studio-configuration.mjs';

const configuration = path => JSON.parse(readFileSync(new URL('../../../'+path,import.meta.url),'utf8')).configuration;

it('preserves the actual chooser hint, omitted values and distinct field capabilities', () => {
  for (const path of ["product/components/interactive-controls/file-input/docs/studio.json", "product/components/composite-widgets/compound-fields/file-uploader/docs/studio.json"]) {
    const fields=resolveStudioConfiguration(configuration(path)).fields;
    expect(fields.find(field=>field.key==='multiple')).toMatchObject({kind:'boolean',default:false});
    expect(fields.find(field=>field.key==='accept')).toMatchObject({default:'any'});
    expect(fields.find(field=>field.key==='accept').options.map(option=>option.value)).toEqual(['any','.txt','image/*']);
  }
  const input=resolveStudioConfiguration(configuration("product/components/interactive-controls/input/docs/studio.json")).fields;
  const textarea=resolveStudioConfiguration(configuration("product/components/interactive-controls/textarea/docs/studio.json")).fields;
  const textField=resolveStudioConfiguration(configuration("product/components/composite-widgets/compound-fields/text-field/docs/studio.json")).fields;
  expect(input.find(field=>field.key==='initial').default).toBe('');
  expect(textarea.find(field=>field.key==='initial').default).toBe('');
  expect(textField.some(field=>field.key==='initial')).toBe(false);
  expect(textarea.some(field=>field.key==='type')).toBe(false);
  expect(input.find(field=>field.key==='type')).toEqual(textField.find(field=>field.key==='type'));
});
