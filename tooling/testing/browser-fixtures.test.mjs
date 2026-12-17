import { afterEach, describe, expect, test } from 'vitest';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { bundleClient, prepareBrowserFixture, prepareStyles, validateBrowserFixtureModule } from './browser-fixtures.mjs';

const roots = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

async function fixtureRoot() {
  const temporary = path.resolve('.tooling');
  await mkdir(temporary, { recursive: true });
  const root = await mkdtemp(path.join(temporary, 'browser-fixture-'));
  roots.push(root);
  await mkdir(path.join(root, 'packages/web/dist/components/example'), { recursive: true });
  await mkdir(path.join(root, 'packages/web/dist/styles'), { recursive: true });
  await writeFile(path.join(root, 'packages/web/dist/styles/tokens.css'), ':root{--vf-test:1;}');
  await writeFile(path.join(root, 'packages/web/dist/styles/family.css'), '[data-example]{padding:16px;}');
  await writeFile(path.join(root, 'packages/web/dist/styles/foundation.css'), '@import "./tokens.css";\n[data-vf-density=compact]{--_vf-test-density:32px;}');
  await writeFile(
    path.join(root, 'packages/web/dist/components/example/example.css'),
    '@import "../../styles/tokens.css";\n@import "../../styles/family.css";\n[data-example]{display:block;}',
  );
  return root;
}

describe('browser fixture infrastructure', () => {
  test('writes owner-provided Web semantics through the shared page and style infrastructure', async () => {
    const root = await fixtureRoot();
    const fixtureModule = {
      browserFixture: {
        component: 'example',
        title: 'Example fixture',
        heading: 'Example browser fixture',
        ports: {
          web: {
            body: '<button data-example>Example</button>',
            script: "document.body.dataset.ready='true';",
          },
        },
      },
    };

    await expect(prepareBrowserFixture({
      root,
      fixturePath: path.join(root, 'product/example/test/browser/fixtures.mjs'),
      fixtureModule,
      port: 'web',
      component: 'example',
    })).resolves.toBe(true);

    const html = await readFile(path.join(root, 'dist/browser-fixtures/components/example/web.html'), 'utf8');
    const css = await readFile(path.join(root, 'dist/browser-fixtures/components/example/example.css'), 'utf8');
    expect(html).toContain('<h1>Example browser fixture</h1>');
    expect(html).toContain('<button data-example>Example</button>');
    expect(html).toContain("<script>document.body.dataset.ready='true';</script>");
    expect(css).toMatch(/--vf-test:\s*1;/);
    expect(css).toMatch(/display:\s*block;/);
    expect(css).toMatch(/padding:\s*16px;/);
    expect(css).not.toContain('@import');
    expect(css).not.toContain('--_vf-test-density');

    fixtureModule.browserFixture.includeFoundation = true;
    await expect(prepareBrowserFixture({
      root,
      fixturePath: path.join(root, 'product/example/test/browser/fixtures.mjs'),
      fixtureModule,
      port: 'web',
      component: 'example',
    })).resolves.toBe(true);
    const composedCss = await readFile(path.join(root, 'dist/browser-fixtures/components/example/example.css'), 'utf8');
    expect(composedCss).toMatch(/--_vf-test-density:\s*32px;/);
    expect(composedCss).toMatch(/--vf-test:\s*1;/);
    expect(composedCss).not.toContain('@import');
  });

  test('custom fixtures preserve declared CSS entry order and nested projected dependencies', async () => {
    const root = await fixtureRoot();
    const outDir = path.join(root, 'custom');
    await mkdir(outDir, { recursive: true });
    await writeFile(path.join(root, 'packages/web/dist/styles/first.css'), '[data-first]{color:red;}');
    await writeFile(path.join(root, 'packages/web/dist/styles/last.css'), '[data-last]{color:blue;}');
    const options = {
      root, outDir, component: 'example',
      styles: ['styles/first.css', 'components/example/example.css', 'styles/last.css'],
    };
    expect(await prepareStyles(options)).toBe('example.css');
    const css = await readFile(path.join(outDir, 'example.css'), 'utf8');
    expect(css).toMatch(/padding:\s*16px;/);
    expect(css).toMatch(/--vf-test:\s*1;/);
    expect(css).not.toContain('@import');
    const order = ['[data-first]', 'display:', '[data-last]'].map((part) => css.indexOf(part));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect(order[0]).toBeLessThan(order[1]);
    expect(order[1]).toBeLessThan(order[2]);
    await expect(prepareStyles({ ...options, styles: ['styles/missing.css'] })).rejects.toThrow();
  });

  test('scoped client bundling ignores unused sibling stories but rejects reachable sibling imports', async () => {
    const root = await fixtureRoot();
    const outDir = path.join(root, 'client');
    await mkdir(outDir, { recursive: true });
    await writeFile(path.join(root, 'stories.mjs'), [
      "export const reactStory = () => document.body.dataset.ready = 'true';",
      "export const vueStory = () => import('@vyrnforge/vue/example');",
    ].join('\n'));
    const config = { root, outDir, component: 'example', port: 'react' };
    await expect(bundleClient({
      ...config,
      contents: "import { reactStory } from './stories.mjs'; reactStory();",
    })).resolves.toBeUndefined();
    const script = await readFile(path.join(outDir, 'react.js'), 'utf8');
    expect(script).toContain('dataset.ready');
    expect(script).not.toContain('@vyrnforge/vue');
    await expect(bundleClient({
      ...config,
      contents: "import { vueStory } from './stories.mjs'; vueStory();",
    })).rejects.toThrow('retains an unsupported sibling import: @vyrnforge/vue/example');
    expect(await readFile(path.join(outDir, 'react.js'), 'utf8')).toBe(script);
  });

  test('reports an unsupported port without creating framework-specific output', async () => {
    const root = await fixtureRoot();
    const fixtureModule = {
      browserFixture: {
        component: 'example',
        title: 'Example fixture',
        heading: 'Example browser fixture',
        ports: { web: { body: '<p>Web only</p>' } },
      },
    };

    await expect(prepareBrowserFixture({
      root,
      fixturePath: path.join(root, 'product/example/test/browser/fixtures.mjs'),
      fixtureModule,
      port: 'react',
      component: 'example',
    })).resolves.toBe(false);
  });

  test('runs an explicit owner preparation hook in-process', async () => {
    const calls = [];
    const fixtureModule = {
      browserFixture: {
        component: 'example',
        prepare: async ({ root, fixturePath, port }) => {
          calls.push({ root, fixturePath, port });
        },
      },
    };

    await expect(prepareBrowserFixture({
      root: '/repo',
      fixturePath: '/repo/product/example/test/browser/fixtures.mjs',
      fixtureModule,
      port: 'react',
      component: 'example',
    })).resolves.toBe(true);
    expect(calls).toEqual([{
      root: '/repo',
      fixturePath: '/repo/product/example/test/browser/fixtures.mjs',
      port: 'react',
    }]);
  });

  test('rejects missing, mismatched, and invalid fixture-module exports', () => {
    const fixturePath = '/repo/product/example/test/browser/fixtures.mjs';
    expect(() => validateBrowserFixtureModule({ fixturePath, fixtureModule: {}, component: 'example' }))
      .toThrow('must export a browserFixture definition');
    expect(() => validateBrowserFixtureModule({
      fixturePath,
      fixtureModule: { browserFixture: { component: 'other', prepare() {} } },
      component: 'example',
    })).toThrow('must declare browserFixture.component as example');
    expect(() => validateBrowserFixtureModule({
      fixturePath,
      fixtureModule: { browserFixture: { component: 'example', prepare: true } },
      component: 'example',
    })).toThrow('browserFixture.prepare must be a function');
  });
});
