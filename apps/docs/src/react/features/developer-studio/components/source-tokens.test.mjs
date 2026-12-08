import { describe, it, expect } from 'vitest';
import { sourceTokens } from './source-tokens.ts';
describe('Studio source display', () => {
  it.each([
    '',
    "import { Button } from '@vyrnforge/react/button';\n\n<Button type=\"button\">Save changes</Button>",
    'const value = "<script>alert(1)</script>";\r\n// example\n/* multiline\n comment */',
    'const text = "escaped \\"quotes\\"";\n<>{text}</>',
  ])('preserves every source character', source => {
    expect(sourceTokens(source).map(token => token.text).join('')).toBe(source);
  });
});
