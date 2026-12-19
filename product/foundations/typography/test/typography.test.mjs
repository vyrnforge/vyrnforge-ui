import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { typographyRoles } from '@vyrnforge/core/typography';
import { textVariants } from '@vyrnforge/web/text';

test('Text and all other consumers have one canonical role vocabulary', () => {
  expect(textVariants).toBe(typographyRoles);
  expect(typographyRoles).toHaveLength(18);
  expect(new Set(typographyRoles).size).toBe(18);
  const application = readFileSync(new URL('../web/application.css', import.meta.url), 'utf8');
  const roles = readFileSync(new URL('../web/roles.css', import.meta.url), 'utf8');
  expect([...application.matchAll(/\[data-vf-typography="([^"]+)"\]/g)].map(match => match[1])).toEqual(typographyRoles);
  expect([...application.matchAll(/\[data-vf-text-variant="([^"]+)"\]/g)].map(match => match[1])).toEqual(typographyRoles);
  for (const role of typographyRoles) {
    expect(roles).toContain('--_vf-type-' + role + '-font-size:');
  }
});
