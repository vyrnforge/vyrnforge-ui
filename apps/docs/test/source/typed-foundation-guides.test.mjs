import { readFileSync, existsSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TokensGuide } from '../../src/react/features/foundations/TokensGuide.tsx';
import { StylingGuide } from '../../src/react/features/foundations/StylingGuide.tsx';
import { ThemingGuide } from '../../src/react/features/foundations/ThemingGuide.tsx';

const links = { tokens: '/tokens/', themes: '/themes/', styling: '/styling/', builder: '/builder/', darkMode: '/dark/', rtl: '/rtl/' };
const render = Guide => renderToStaticMarkup(createElement(Guide, { links }));

describe('typed foundation reference guides', () => {
  it('routes presentation through typed features without retaining legacy render functions', () => {
    expect(existsSync(new URL('../../react-reference.mjs', import.meta.url))).toBe(false);
    const routes = readFileSync(new URL('../../src/react/features/reference/ReferenceContent.tsx', import.meta.url), 'utf8');
    expect(routes).not.toMatch(/function (?:foundationCode|tokensGuide|stylingGuide|themesGuide)\(/);
    for (const name of ['TokensGuide','StylingGuide','ThemingGuide','ThemePreviews']) {
      const source = readFileSync(new URL('../../src/react/features/foundations/' + name + '.tsx', import.meta.url), 'utf8');
      expect(source).not.toMatch(/\bcreateElement\s*\(|@ts-nocheck/);
    }
  });
  it('preserves semantic token and CSS guide landmarks, samples and cross links', () => {
    const tokens = render(TokensGuide);
    expect(tokens).toContain('data-vf-docs-react-tokens');
    expect(tokens).toContain('id="react-foundation-token-basics"');
    expect(tokens).toContain('tokens.radius.control');
    expect(tokens).toContain('href="/themes/"');
    const styling = render(StylingGuide);
    expect(styling).toContain('data-vf-docs-react-styling');
    expect(styling).toContain('id="react-foundation-style-overrides"');
    expect(styling).toContain('@vyrnforge/web/styles.css');
    expect(styling).toContain('href="/tokens/"');
  });
  it('preserves real theme scopes, example code and authoring links', () => {
    const themes = render(ThemingGuide);
    expect(themes).toContain('data-vf-docs-react-theme-previews');
    for (const name of ['Light','Dark','Custom dark']) expect(themes).toContain('aria-label="' + name + ' semantic colors"');
    expect(themes).toContain('createTheme');
    expect(themes).toContain('href="/builder/"');
    expect(themes).toContain('href="/rtl/"');
  });
});
