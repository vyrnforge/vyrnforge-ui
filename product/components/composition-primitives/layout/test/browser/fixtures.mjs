import { appendFile, copyFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { prepareStyles } from '../../../../../../tooling/testing/browser-fixtures.mjs';

export const browserFixture = {
  component: 'layout',
  prepare: async ({ port }) => {
    const root = process.cwd();
    const outDir = path.join(root, 'dist/browser-fixtures/components/layout');
    await mkdir(outDir, { recursive: true });
    const fixtureCss = `
      html { font-size: 16px; }
      body { margin: 0; padding: 24px; --vf-auto-grid-min-item-size: 9rem; font-family: sans-serif; }
      #container { box-sizing: border-box; max-inline-size: 40rem; margin-inline: auto; inline-size: 100%; padding-inline: var(--vf-space-md); }
      #actions { inline-size: min(100%, 13rem); }
      #auto-grid { inline-size: min(100%, 31rem); }
      #inline { inline-size: min(100%, 20rem); }
      #controls { inline-size: min(100%, 20rem); }
      #controls > input { min-inline-size: 0; flex: 1 1 auto; }
      button { min-inline-size: 6rem; }
    `;
    await prepareStyles({ root, outDir, component: 'layout', styles: ['styles/tokens.css', 'styles/foundation.css', 'components/layout/layout.css'] });
    await appendFile(path.join(outDir, 'layout.css'), fixtureCss);
    if (port === 'web') {
      // Test real granular projected entrypoints, with their relative imports intact.
      // The two links deliberately load in opposite orders without the reset.
      const granular = path.join(outDir, 'granular');
      for (const file of ['styles/tokens.css', 'components/layout/layout.css']) {
        const target = path.join(granular, file);
        await mkdir(path.dirname(target), { recursive: true });
        await copyFile(path.join(root, 'packages/web/dist', file), target);
      }
      await appendFile(path.join(granular, 'components/layout/layout.css'), fixtureCss);
    }
    const page = (body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="stylesheet" href="./layout.css"><title>Layout CSS recipe fixture</title></head><body>${body}</body></html>`;
    const cards = ['A', 'B', 'C', 'D'];
    const native = `<main id="container"><section id="stack" data-vf-flow data-vf-flow-gap="lg" data-vf-flow-align="start" aria-labelledby="heading">
      <h1 id="heading">Layout CSS fixture</h1>
      <section id="auto-grid" data-vf-auto-grid data-vf-auto-grid-gap="sm">${cards.map((label, i) => `<article id="card-${String.fromCharCode(97 + i)}">${label}</article>`).join('')}</section>
      <div id="actions" dir="rtl" data-vf-flow data-vf-flow-direction="inline" data-vf-flow-wrap="wrap" data-vf-flow-gap="sm" data-vf-flow-align="center" data-vf-flow-justify="space-between"><button id="first" type="button">First</button><button id="second" type="button">Second</button><button id="third" type="button">Third</button></div>
      <div id="inline" data-vf-flow data-vf-flow-direction="inline" data-vf-flow-gap="sm" data-vf-flow-align="baseline" data-vf-flow-justify="space-between"><span>Alpha</span><strong>Beta</strong></div>
      <div id="controls" data-vf-flow data-vf-flow-direction="inline" data-vf-flow-gap="xs"><input id="search" aria-label="Search query"><button type="button">Search</button></div>
      </section></main>`;
    if (port === 'web') {
      await writeFile(path.join(outDir, `${port}.html`), page(native));
    }
    if (port === 'react') {
      const { createElement: h } = await import('react');
      const { renderToString } = await import('react-dom/server');
      const { Flow, AutoGrid } = await import('@vyrnforge/react/layout');
      const markup = renderToString(h('main', { id: 'container' },
        h(Flow, { as: 'section', id: 'stack', gap: 'lg', align: 'start', 'aria-labelledby': 'heading' },
          h('h1', { id: 'heading' }, 'Layout CSS fixture'),
          h(AutoGrid, { as: 'section', id: 'auto-grid', gap: 'sm' },
            ...cards.map((label, i) => h('article', { id: `card-${String.fromCharCode(97 + i)}`, key: label }, label))),
          h(Flow, { id: 'actions', dir: 'rtl', direction: 'inline', wrap: 'wrap', gap: 'sm',
              align: 'center', justify: 'space-between' },
            ...['First', 'Second', 'Third'].map(label =>
              h('button', { id: label.toLowerCase(), type: 'button', key: label }, label))),
          h(Flow, { id: 'inline', direction: 'inline', gap: 'sm', align: 'baseline', justify: 'space-between' },
            h('span', null, 'Alpha'), h('strong', null, 'Beta')),
          h(Flow, { id: 'controls', direction: 'inline', gap: 'xs' },
            h('input', { id: 'search', 'aria-label': 'Search query' }),
            h('button', { type: 'button' }, 'Search'))
        )));
      await writeFile(path.join(outDir, 'react.html'), page(markup));
      // The default-first example is tested as a real public React composition,
      // without assigning gap, width, padding, margin or control-size props.
      const { Input } = await import('@vyrnforge/react/input');
      const { Text } = await import('@vyrnforge/react/text');
      const formMarkup = renderToString(h('main', { id: 'container' },
        h('h1', null, 'Default-first React form'),
        h('form', { id: 'form-example' },
          h(Flow, { id: 'react-flow-block' },
            h('label', { htmlFor: 'layout-react-email' }, 'Contact email'),
            h(Input, { id: 'layout-react-email', name: 'email', type: 'email', 'aria-describedby': 'layout-react-email-help' }),
            h(Text, { as: 'p', id: 'layout-react-email-help' }, 'Used for account notifications.')))));
      await prepareStyles({ root, outDir, component: 'react-form', styles: ['styles/tokens.css', 'styles/internal/typography-roles.css', 'styles/foundation.css', 'components/layout/layout.css', 'styles/form-controls.css', 'components/input/input.css', 'components/text/text.css'] });
      await appendFile(path.join(outDir, 'react-form.css'), `${fixtureCss}\nbody { background: var(--vf-color-surface); color: var(--vf-color-text); }\n#container > h1 { overflow-wrap: anywhere; }`);
      await writeFile(path.join(outDir, 'react-form.html'),
        '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="./react-form.css"><title>Default-first React form</title></head><body>' + formMarkup + '</body></html>');
    }
  },
};
