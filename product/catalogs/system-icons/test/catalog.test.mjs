import { describe, expect, test } from 'vitest';
import * as catalog from '@vyrnforge/icons';
import * as systemIcons from '@vyrnforge/icons/system-icons';
import { readFileSync } from 'node:fs';
import { arrowDownIcon } from '@vyrnforge/icons/arrow-down';
import { arrowLeftIcon } from '@vyrnforge/icons/arrow-left';
import { arrowRightIcon } from '@vyrnforge/icons/arrow-right';
import { checkCircleIcon } from '@vyrnforge/icons/check-circle';
import { microphoneOffIcon } from '@vyrnforge/icons/microphone-off';

const manifest = JSON.parse(readFileSync(new URL('../../../../packages/icons/package.json', import.meta.url), 'utf8'));
const catalogPrefix = './system-icons/';
const iconNames = Object.keys(manifest.exports)
  .filter((name) => name.startsWith(catalogPrefix))
  .map((name) => name.slice(catalogPrefix.length))
  .sort();
const exportName = (name) => name.replace(/-([a-z])/g, (_, char) => char.toUpperCase()) + 'Icon';

describe('@vyrnforge/icons catalog', () => {
  test('exports each declared icon subpath as the same complete root IconDefinition', async () => {
    expect(iconNames.length).toBeGreaterThan(0);
    expect(Object.keys(catalog).sort()).toEqual(iconNames.map(exportName).sort());
    expect(systemIcons).toEqual(catalog);

    for (const name of iconNames) {
      const key = exportName(name);
      const icon = catalog[key];
      const granular = await import('@vyrnforge/icons/' + name);
      const canonical = await import('@vyrnforge/icons/system-icons/' + name);
      expect(Object.keys(granular), name).toEqual([key]);
      expect(granular[key], name).toBe(icon);
      expect(canonical[key], name).toBe(icon);
      expect(icon.name, key).toBe(name);
      const viewBox = icon.viewBox.trim().split(/\s+/).map(Number);
      expect(viewBox.length, key).toBe(4);
      expect(viewBox.every(Number.isFinite), key).toBe(true);
      expect(viewBox[2], key).toBeGreaterThan(0);
      expect(viewBox[3], key).toBeGreaterThan(0);

      for (const variant of ['outlined', 'filled']) {
        for (const shape of ['rounded', 'sharp']) {
          const glyph = icon.variants[variant][shape];
          expect(glyph.paths.length, key + ':' + variant + ':' + shape).toBeGreaterThan(0);
          for (const path of glyph.paths) {
            expect(path.d.trim(), key + ':' + variant + ':' + shape).not.toBe('');
          }
        }
      }
    }
  });

  test('keeps search and link geometry aligned while varying weight and terminals', () => {
    for (const icon of [catalog.searchIcon, catalog.linkIcon]) {
      for (const shape of ['rounded', 'sharp']) {
        const outline = icon.variants.outlined[shape].paths;
        const filled = icon.variants.filled[shape].paths;
        expect(filled.map(path => path.d)).toEqual(outline.map(path => path.d));
        for (const path of filled) {
          expect(path.strokeWidth).toBeGreaterThan(outline[0].strokeWidth);
          expect(path.strokeLinecap).toBe(shape === 'rounded' ? 'round' : 'butt');
        }
      }
    }
  });

  test('renders ellipses and punctuation without relying on line caps', () => {
    for (const shape of ['rounded', 'sharp']) {
      for (const icon of [catalog.moreHorizontalIcon, catalog.moreVerticalIcon]) {
        const paths = icon.variants.outlined[shape].paths;
        expect(paths).toHaveLength(3);
        for (const path of paths) expect(path.fill).toBe('currentColor');
      }
      for (const icon of Object.values(catalog)) {
        for (const path of icon.variants.outlined[shape].paths) {
          expect(path.d, icon.name).not.toMatch(/[hv]\.01$/);
        }
      }
    }
  });

  test('preserves the corrected cardinal arrowhead artwork in rounded and sharp variants', () => {
    const arrowheads = [
      [arrowDownIcon, 'M6 13l6 6 6-6'],
      [arrowLeftIcon, 'M11 6l-6 6 6 6'],
      [arrowRightIcon, 'M13 6l6 6-6 6'],
    ];
    for (const [icon, expected] of arrowheads) {
      for (const shape of ['rounded', 'sharp']) {
        expect(icon.variants.outlined[shape].paths[1].d, icon.name + ':' + shape)
          .toBe(expected);
      }
    }
  });

  test('preserves corrected closed status-circle and microphone artwork', () => {
    expect(checkCircleIcon.variants.outlined.rounded.paths[1].d)
      .toBe('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z');
    for (const shape of ['rounded', 'sharp']) {
      const path = microphoneOffIcon.variants.filled[shape].paths[0].d;
      expect(path).toContain('V21H17v2H7v-2h3.5');
      expect(path).not.toContain('V22H17v2H7v-2h3.5');
    }
  });

});
