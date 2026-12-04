import { appendFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { prepareStyles } from '../../../../../../../tooling/testing/browser-fixtures.mjs';

export const browserFixture = {
  component: 'text',
  prepare: async ({ port }) => {
    const root = process.cwd();
    const outDir = path.join(root, 'dist/browser-fixtures/components/text');
    await mkdir(outDir, { recursive: true });

    const compositionComponents = ['web', 'react'].includes(port) ? ['button', 'link', 'code', 'kbd'] : [];
    // Component CSS intentionally precedes Text CSS. Resolve the real projected
    // imports while preserving the layer-order and custom consumer role witness.
    await prepareStyles({
      root, outDir, component: 'text',
      styles: [
        'styles/tokens.css',
        'styles/internal/typography-roles.css',
        'styles/native-elements.css',
        ...compositionComponents.map((component) => 'components/' + component + '/' + component + '.css'),
        'components/text/text.css',
      ],
    });
    await appendFile(path.join(outDir, 'text.css'), '\n[data-vf-text][data-vf-text-variant="poster"] { font-size: 2.625rem; font-weight: 700; }\n');

    const page = (body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="stylesheet" href="./text.css"><title>Text fixture</title></head><body><main><h1>Text fixture</h1>${body}</main></body></html>`;

    if (port === 'web') {
      await writeFile(path.join(outDir, 'web.html'), page(`
        <h2 id="heading" data-vf-text data-vf-text-variant="heading-md">Typography</h2>
        <p id="body" data-vf-text data-vf-text-variant="body-md">Readable body copy</p>
        <span id="label" data-vf-text data-vf-text-variant="label-md">Account name</span>
        <span id="overline" data-vf-text data-vf-text-variant="overline">Case-Sensitive Ωß</span>
        <p id="poster" data-vf-text data-vf-text-variant="poster">Custom poster</p>
        <blockquote id="quote" data-vf-text data-vf-text-variant="body-lg" cite="https://example.com/source">Quotation</blockquote>
        <mark id="mark" data-vf-text data-vf-text-variant="body-md">Highlighted</mark>
        <time id="time" data-vf-text data-vf-text-variant="caption" datetime="2026-11-10">November 10, 2026</time>

        <section aria-label="Native typography composition">
          <h1 id="semantic-heading" data-vf-text data-vf-text-variant="body-sm">Semantic heading with a body-sized visual treatment</h1>
          <a id="composed-link" data-vf-link data-vf-text data-vf-text-variant="body-sm" href="#target">Composed link</a>
          <button id="composed-button" data-vf-button data-vf-variant="primary" data-vf-size="md" data-vf-text data-vf-text-variant="label-sm" type="button">Composed button</button>
          <code id="default-code" data-vf-code>default code</code>
          <code id="composed-code" data-vf-code data-vf-text data-vf-text-variant="body-lg">composed code</code>
          <kbd id="default-kbd" data-vf-kbd>Ctrl</kbd>
          <kbd id="composed-kbd" data-vf-kbd data-vf-text data-vf-text-variant="body-sm">Shift</kbd>
          <mark id="composed-mark" data-vf-text data-vf-text-variant="heading-xs">Highlighted text</mark>
          <span id="target">Target</span>
        </section>

        <article data-vf-prose>
          <h1 id="prose-heading">Native prose heading</h1>
          <h2 id="prose-explicit" data-vf-text data-vf-text-variant="body-sm">Native h2 with explicit Text treatment</h2>
          <p>Native paragraph remains ordinary prose rather than a Paragraph component.</p>
        </article>
      `));
    }

    if (port === 'react') {
      const { createElement } = await import('react');
      const { renderToString } = await import('react-dom/server');
      const { Text } = await import('@vyrnforge/react/text');
      const { Code, CodeBlock } = await import('@vyrnforge/react/code');
      const { Kbd } = await import('@vyrnforge/react/kbd');
      const markup = renderToString(createElement('div', null,
        createElement(Text, { id: 'heading', as: 'h2', variant: 'heading-md' }, 'Typography'),
        createElement(Text, { id: 'body', as: 'p', variant: 'body-md' }, 'Readable body copy'),
        createElement(Text, { id: 'label', variant: 'label-md' }, 'Account name'),
        createElement(Text, { id: 'overline', variant: 'overline' }, 'Case-Sensitive Ωß'),
        createElement(Text, { id: 'poster', as: 'p', variant: 'poster' }, 'Custom poster'),
        createElement(Text, { id: 'quote', as: 'blockquote', variant: 'body-lg', cite: 'https://example.com/source' }, 'Quotation'),
        createElement(Text, { id: 'mark', as: 'mark', variant: 'body-md' }, 'Highlighted'),
        createElement(Text, { id: 'time', as: 'time', variant: 'caption', dateTime: '2026-11-10' }, 'November 10, 2026'),
        createElement('section', { 'aria-label': 'React native typography composition' },
          createElement(Code, { id: 'default-code' }, 'default code'),
          createElement(Code, { id: 'composed-code', variant: 'body-lg' }, 'composed code'),
          createElement(CodeBlock, { id: 'composed-code-block' }, 'pnpm build'),
          createElement(Kbd, { id: 'default-kbd' }, 'Ctrl'),
          createElement(Kbd, { id: 'composed-kbd', variant: 'body-sm' }, 'Shift')
        )
      ));
      await writeFile(path.join(outDir, 'react.html'), page(markup));
    }

    if (port === 'vue') {
      const { createSSRApp, h } = await import('vue');
      const { renderToString } = await import('@vue/server-renderer');
      const { Text } = await import('@vyrnforge/vue/text');
      const markup = await renderToString(createSSRApp({
        render: () => h('div', null, [
          h(Text, { id: 'heading', as: 'h2', variant: 'heading-md' }, () => 'Typography'),
          h(Text, { id: 'body', as: 'p', variant: 'body-md' }, () => 'Readable body copy'),
          h(Text, { id: 'label', variant: 'label-md' }, () => 'Account name'),
          h(Text, { id: 'overline', variant: 'overline' }, () => 'Case-Sensitive Ωß'),
          h(Text, { id: 'poster', as: 'p', variant: 'poster' }, () => 'Custom poster'),
          h(Text, { id: 'quote', as: 'blockquote', variant: 'body-lg', cite: 'https://example.com/source' }, () => 'Quotation'),
          h(Text, { id: 'mark', as: 'mark', variant: 'body-md' }, () => 'Highlighted'),
          h(Text, { id: 'time', as: 'time', variant: 'caption', datetime: '2026-11-10' }, () => 'November 10, 2026')
        ])
      }));
      await writeFile(path.join(outDir, 'vue.html'), page(markup));
    }

    if (port === 'angular') {
      await import('@angular/compiler');
      const { Component, provideZonelessChangeDetection } = await import('@angular/core');
      const { bootstrapApplication } = await import('@angular/platform-browser');
      const { renderApplication } = await import('@angular/platform-server');
      const { VfTextDirective } = await import('@vyrnforge/angular/text');
      class App {}
      Component({
        selector: 'vf-text-test',
        standalone: true,
        imports: [VfTextDirective],
        template: '<main><h1>Text fixture</h1><h2 id="heading" vfText variant="heading-md">Typography</h2><p id="body" vfText variant="body-md">Readable body copy</p><span id="label" vfText variant="label-md">Account name</span><span id="overline" vfText variant="overline">Case-Sensitive Ωß</span><p id="poster" vfText variant="poster">Custom poster</p><blockquote id="quote" vfText variant="body-lg" cite="https://example.com/source">Quotation</blockquote><mark id="mark" vfText variant="body-md">Highlighted</mark><time id="time" vfText variant="caption" datetime="2026-11-10">November 10, 2026</time></main>'
      })(App);
      const html = await renderApplication(
        (context) => bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] }, context),
        { document: '<!doctype html><html lang="en"><head><title>Text fixture</title><link rel="stylesheet" href="./text.css"></head><body><vf-text-test></vf-text-test></body></html>' }
      );
      await writeFile(path.join(outDir, 'angular.html'), html);
    }
  },
};
