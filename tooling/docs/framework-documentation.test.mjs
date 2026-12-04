import { describe, expect, it } from 'vitest';
import { transform } from 'esbuild';
import { compileNativeDocumentation } from './native-documentation.mjs';
import { deriveAccessibilityReferences } from './standard-references.mjs';
import { compileFrameworkDocumentation, parseMarkdownDocument } from './framework-documentation.mjs';

// The checked-in documentation sources are immutable during this suite.
// Reuse each compiled framework model; parser fixtures and TSX transforms
// remain independent. No production compiler cache is introduced.
const documentationModels = new Map();
function documentationModel(framework) {
  if (!documentationModels.has(framework)) {
    documentationModels.set(framework, compileFrameworkDocumentation(framework));
  }
  return documentationModels.get(framework);
}

describe('Portable Markdown code examples', () => {
  it('compiles fenced TSX and import blocks as source, not visible backtick paragraphs', () => {
    const parsed = parseMarkdownDocument([
      '# React example',
      '',
      'A short introduction.',
      '',
      '## Setup',
      '',
      '\x60\x60\x60tsx',
      "import { Text } from '@vyrnforge/react/text';",
      '<Text as="h2" variant="heading-md">Heading</Text>',
      '\x60\x60\x60',
      '',
      'Use the semantic host.',
    ].join('\n'));
    expect(parsed.intro).toEqual([{ type: 'paragraph', text: 'A short introduction.' }]);
    expect(parsed.sections[0].blocks).toEqual([
      { type: 'code', language: 'tsx', text: "import { Text } from '@vyrnforge/react/text';\n<Text as=\"h2\" variant=\"heading-md\">Heading</Text>" },
      { type: 'paragraph', text: 'Use the semantic host.' },
    ]);
    expect(() => parseMarkdownDocument('# Example\n\n\x60\x60\x60tsx\nunterminated'))
      .toThrow('Unclosed fenced code block');
  });
});

describe('React documentation compiler preflight', () => {
  it('uses actual public React package exports and product-owned Button content', () => {
    const react = documentationModel('react');
    const native = documentationModel('native-web');
    const button = react.componentCatalog.find((component) => component.id === 'button');

    expect(button).toBeDefined();
    expect(react.packageName).toBe('@vyrnforge/react');
    expect(react.packageManifest.exports['./button']).toBeDefined();
    expect(button.publicEntrypoints).toContain('@vyrnforge/react/button');
    expect(button.showcaseAvailable).toBe(true);
    expect(button.apiAvailable).toBe(true);
    expect(react.componentShowcasePages.some((page) => page.id === 'button')).toBe(true);
    expect(react.componentApiPages.some((page) => page.id === 'button')).toBe(true);

    const nativeButton = native.componentCatalog.find((component) => component.id === 'button');
    expect(button.sharedSourcePath).toBe(nativeButton.sharedSourcePath);
    expect(button.sharedContent).toEqual(nativeButton.sharedContent);
    expect(button.atlas).toEqual(nativeButton.atlas);
    expect(button.atlas.unit).toBe('component:button');
    expect(button.atlas.rootSelector).toBe('[data-vf-button]');
    expect(button.atlas.parts.map(part => part.id)).toEqual(['root', 'content', 'padding', 'focus', 'busy']);
    expect(button.atlas.styles.flatMap(group => group.properties).map(entry => entry.property)).toContain('background-color');
    expect(button.atlas.relationships.map(relation => relation.target)).toContain('pattern:button-group');
    expect(JSON.parse(JSON.stringify(button.atlas))).toEqual(button.atlas);

    expect(button.frameworkSourcePath).toBe('product/components/interactive-controls/button/react/docs/index.md');
    expect(button.frameworkContent?.title).toBe('React Button');
    expect(button.frameworkContent?.sections.map((section) => section.heading))
      .toEqual(['React setup', 'Icon actions', 'Floating Action Button']);
    expect(JSON.stringify(button.frameworkContent)).toContain("@vyrnforge/react/button");
    expect(nativeButton.frameworkSourcePath).not.toBe(button.frameworkSourcePath);
  });

  it('parses the checked-in React Button examples without substituting Native Web HTML', async () => {
    const model = documentationModel('react');
    const button = model.componentCatalog.find((component) => component.id === 'button');
    const examples = button.examples.filter((example) => ['button/basic', 'button/variants', 'button/sizes', 'button/states', 'button/forms'].includes(example.id));

    expect(examples).toHaveLength(5);
    for (const example of examples) {
      expect(example.language).toBe('tsx');
      expect(example.sourcePath).toMatch(/\/react\.tsx$/);
      expect(example.source).toContain("from '@vyrnforge/react/button'");
      expect(example.source).toContain('<Button');
      const compiled = await transform(example.source, { loader: 'tsx', format: 'esm', jsx: 'automatic', target: 'es2022' });
      expect(compiled.code).toContain('@vyrnforge/react/button');
    }
    expect(button.examples.every((example) => example.sourcePath.endsWith('/react.tsx'))).toBe(true);
    const placements = new Map([
      ['button/variants', 'Variants'],
      ['button/sizes', 'Sizes'],
      ['button/states', 'States and async work'],
      ['button/icons', 'Accessible icon actions'],
      ['button/fab', 'Floating Action Button'],
      ['button/forms', 'Forms'],
      ['button/density', 'Density and target sizing'],
    ]);
    const reactIds = new Set(button.examples.map((example) => example.id));
    expect(reactIds).toEqual(new Set(['button/basic', ...placements.keys()]));
    const headings = new Set(button.sharedContent.sections.map((section) => section.heading));
    for (const example of button.examples) {
      expect(example.documentationSection, example.id)
        .toBe(example.id === 'button/basic' ? null : placements.get(example.id));
      if (example.documentationSection) expect(headings.has(example.documentationSection)).toBe(true);
    }
    const nativeButton = documentationModel('native-web').componentCatalog
      .find((component) => component.id === 'button');
    for (const example of nativeButton.examples) {
      if (example.id === 'button/basic') expect(example.documentationSection).toBeNull();
      else expect(example.documentationSection).toBe(placements.get(example.id));
    }
  });

  it('separates action, pressed-state and composition example owners without inventing a Button Group API', () => {
    for (const framework of ['react', 'native-web']) {
      const model = documentationModel(framework);
      const button = model.componentCatalog.find((owner) => owner.id === 'button');
      const toggle = model.componentCatalog.find((owner) => owner.id === 'toggle-button');
      const group = model.patternCatalog.find((owner) => owner.id === 'button-group');
      expect(button.examples.every((example) => !['button/joined', 'button/toggle'].includes(example.id))).toBe(true);
      expect(group).toMatchObject({ guideOnly: true, showcaseAvailable: true, apiAvailable: false, apiRoute: null,
        publicEntrypoints: [], showcaseRoute: 'patterns/button-group/' });
      expect(model.componentCatalog.some((owner) => owner.id === 'button-group')).toBe(false);
      expect(model.apiPages.some((owner) => owner.id === 'button-group')).toBe(false);
      expect(group.examples.map((example) => example.id).sort()).toEqual([
        'button-group/horizontal', 'button-group/icons',
        ...(framework === 'react' ? ['button-group/mixed'] : []), 'button-group/separate',
        ...(framework === 'react' ? ['button-group/toggles'] : []), 'button-group/vertical',
      ]);
      for (const example of group.examples) {
        expect(group.sharedContent.sections.some((section) => section.heading === example.documentationSection)).toBe(true);
      }
      if (framework === 'react') {
        expect(toggle.examples.map((example) => example.id).sort()).toEqual(['toggle-button/basic', 'toggle-button/controlled', 'toggle-button/icon-text', 'toggle-button/icons', 'toggle-button/sizes', 'toggle-button/states', 'toggle-button/text-only']);
        expect(toggle.examples.find((example) => example.id === 'toggle-button/icons').documentationSection).toBe('Icon-only toggles');
        const toggleGroup = model.componentCatalog.find((owner) => owner.id === 'toggle-group');
        expect(toggleGroup.showcaseAvailable).toBe(true);
        expect(toggleGroup.apiAvailable).toBe(true);
        expect(toggleGroup.examples.map((example) => example.id).sort()).toEqual(['toggle-group/basic', 'toggle-group/icons', 'toggle-group/multiple', 'toggle-group/required']);
        for (const example of toggleGroup.examples) {
          expect(toggleGroup.sharedContent.sections.some((section) => section.heading === example.documentationSection)).toBe(true);
        }
      }
    }
  });

  it('does not invent an Elements Button API or guide for catalog symmetry', () => {
    const elements = documentationModel('elements');
    expect(elements.componentCatalog.some((component) => component.id === 'button')).toBe(false);
  });
});

describe('Layout guide discovery and CSS-only responsibility', () => {
  it('builds one Native Web Flow/AutoGrid guide and does not invent framework layout entrypoints', () => {
    const native = documentationModel('native-web');
    const layout = native.componentCatalog.find((owner) => owner.id === 'layout');
    expect(layout).toBeDefined();
    expect(layout.title).toBe('Layout');
    expect(layout.showcaseAvailable).toBe(true);
    expect(layout.apiAvailable).toBe(true);
    expect(layout.publicEntrypoints).toEqual(['@vyrnforge/web/styles/layout.css']);
    expect(layout.sharedSourcePath).toBe('product/components/composition-primitives/layout/docs/index.md');
    expect(layout.sharedContent.title).toBe('Layout: Flow & AutoGrid');
    const sections = new Set(layout.sharedContent.sections.map((section) => section.heading));
    for (const heading of [
      'Flow: vertical rhythm', 'Flow: one inline row', 'Flow: wrapping peers',
      'AutoGrid: intrinsic equal tracks', 'Semantic groups and forms', 'Dividers and thematic breaks',
      'Migration from older layout names', 'Accessibility, responsive behavior, and evidence',
    ]) expect(sections.has(heading)).toBe(true);
    expect(layout.examples.map((example) => example.id)).toEqual(expect.arrayContaining([
      'layout/basic', 'layout/flow-block', 'layout/flow-inline',
      'layout/flow-wrap', 'layout/auto-grid', 'layout/semantic-groups', 'layout/dividers',
    ]));
    for (const example of layout.examples) {
      expect(example.language).toBe('html');
      expect(example.sourcePath).toMatch(/\/native-web\.html$/);
      if (example.documentationSection) expect(sections.has(example.documentationSection)).toBe(true);
    }
    expect(layout.accessibility).toMatchObject({
      component: 'layout',
      reviewStatus: 'review-required',
      aria: { status: 'not-applicable' },
    });
    for (const framework of ['angular', 'vue', 'elements']) {
      const model = documentationModel(framework);
      const cssGuide = model.componentCatalog.find((component) => component.id === 'layout');
      expect(cssGuide).toMatchObject({
        guideOnly: true, apiAvailable: false,
        cssRecipeStyle: '@vyrnforge/web/styles/layout.css',
        publicEntrypoints: [],
      });
      expect(model.componentApiPages.some((component) => component.id === 'layout')).toBe(false);
    }
  });
});

describe('React Layout components and shared CSS fallback across framework sources', () => {
  it('discovers actual public React Flow/AutoGrid components and product-owned use-case examples', async () => {
    const react = documentationModel('react');
    const layout = react.componentCatalog.find((component) => component.id === 'layout');
    expect(layout).toMatchObject({
      kind: 'component', guideOnly: false, apiAvailable: true,
      cssRecipeStyle: null, publicEntrypoints: ['@vyrnforge/react/layout'],
    });
    expect(layout.frameworkSourcePath).toBe('product/components/composition-primitives/layout/react/docs/index.md');
    expect(layout.frameworkContent.title).toBe('React Layout');
    expect(layout.showcaseAvailable).toBe(true);
    expect(react.componentApiPages.some((component) => component.id === 'layout')).toBe(true);
    expect(layout.examples).toHaveLength(7);
    for (const example of layout.examples) {
      expect(example.sourcePath.endsWith('/react.tsx')).toBe(true);
      const compiled = await transform(example.source, { loader: 'tsx', jsx: 'automatic', target: 'es2022', format: 'esm' });
      expect(example.source).toContain("from '@vyrnforge/react/layout'");
      expect(compiled.code).toContain('@vyrnforge/react/layout');
    }
    const web = documentationModel('native-web');
    expect(web.componentCatalog.find((component) => component.id === 'layout')?.apiAvailable).toBe(true);
  });
});

describe('Layout example ergonomics', () => {
  it('keeps all published Native Web and React layout examples free of per-instance inline CSS', () => {
    for (const framework of ['native-web', 'react']) {
      const model = documentationModel(framework);
      const layout = model.componentCatalog.find((component) => component.id === 'layout');
      expect(layout.examples).toHaveLength(7);
      for (const example of layout.examples) {
        expect(example.source, example.sourcePath).not.toMatch(/\bstyle\s*=\s*(?:\{|["'])/);
      }
    }
  });

  it('documents semantic, undecorated lists rather than an invented card component', () => {
    for (const framework of ['native-web', 'react']) {
      const layout = documentationModel(framework).componentCatalog.find((component) => component.id === 'layout');
      const grid = layout.examples.find((example) => example.id === 'layout/auto-grid');
      expect(grid.source).toMatch(framework === 'react' ? /<AutoGrid as="ul">/ : /<ul data-vf-auto-grid>/);
      expect(grid.source).toContain('<li');
      expect(grid.source).not.toMatch(/list-style\s*:\s*none|listStyle/);
    }
  });
});

describe('Layout accessibility reference links', () => {
  it('maps every Layout WCAG 2.2 criterion to a named official reference for Native and React', () => {
    const expected = [
      ['1.3.1', 'Info and Relationships', 'info-and-relationships'],
      ['1.3.2', 'Meaningful Sequence', 'meaningful-sequence'],
      ['1.4.10', 'Reflow', 'reflow'],
      ['2.1.1', 'Keyboard', 'keyboard'],
      ['2.4.3', 'Focus Order', 'focus-order'],
      ['2.4.7', 'Focus Visible', 'focus-visible'],
    ].map(([id, label, slug]) => ({
      id,
      label,
      url: `https://www.w3.org/WAI/WCAG22/Understanding/${slug}`,
    }));
    for (const framework of ['native-web', 'react']) {
      const layout = documentationModel(framework).componentCatalog
        .find((component) => component.id === 'layout');
      expect(layout.standardReferences.criteria).toEqual(expected);
      expect(layout.standardReferences.reviewStatus).toBe('review-required');
    }
  });
});

describe('React Typography uses Native Web contracts for Text, Code and Kbd', () => {
  it('publishes Code and Kbd as real React public surfaces with authored React examples', async () => {
    const react = documentationModel('react');
    const native = documentationModel('native-web');
    for (const [id, imports] of [
      ['code', ['Code', 'CodeBlock']],
      ['kbd', ['Kbd']],
    ]) {
      const product = react.componentCatalog.find((component) => component.id === id);
      const baseline = native.componentCatalog.find((component) => component.id === id);
      expect(product).toBeDefined();
      expect(product.publicEntrypoints).toContain(`@vyrnforge/react/${id}`);
      expect(product.sharedContent).toEqual(baseline.sharedContent);
      expect(product.frameworkSourcePath).toBe(`product/components/elemental-primitives/typography/${id}/react/docs/index.md`);
      expect(product.examples).toHaveLength(1);
      const example = product.examples[0];
      expect(example.sourcePath).toBe(`product/components/elemental-primitives/typography/${id}/examples/basic/react.tsx`);
      expect(example.source).toContain(`from '@vyrnforge/react/${id}'`);
      for (const name of imports) expect(example.source).toContain(`<${name}`);
      expect(example.source).not.toContain("@vyrnforge/web/styles/");
      expect(example.source).toContain("from '@vyrnforge/react/text'");
      expect(example.source).toContain('<Text as="p">');
      if (id === 'code') {
        expect(example.source).not.toContain('<section>');
        expect(example.source).toContain("from '@vyrnforge/react/layout'");
        expect(example.source).toContain('<Flow gap="sm">');
      }
      const transformed = await transform(example.source, { loader: 'tsx', format: 'esm', jsx: 'automatic', target: 'es2022' });
      expect(transformed.code).toContain(`@vyrnforge/react/${id}`);
    }
    const text = react.componentCatalog.find((component) => component.id === 'text');
    expect(text.publicEntrypoints).toContain('@vyrnforge/react/text');
    expect(text.frameworkSourcePath).toBe('product/components/elemental-primitives/typography/text/react/docs/index.md');
    for (const id of ['text', 'code', 'kbd']) {
      const component = react.componentCatalog.find((entry) => entry.id === id);
      expect(component.frameworkContent.sections.find((section) => section.heading === 'React setup')).toBeDefined();
      expect(JSON.stringify(component.frameworkContent)).not.toContain('@vyrnforge/web/styles.css');
    }
  });
});

describe('React Text consumer-first guide examples', () => {
  it('discovers three real product-owned examples without duplicating the supported type scale', async () => {
    const model = documentationModel('react');
    const text = model.componentCatalog.find((component) => component.id === 'text');
    const examples = text.examples.slice().sort((a, b) => a.id.localeCompare(b.id));
    expect(examples.map((example) => example.id)).toEqual([
      'text/basic', 'text/semantic-composition', 'text/type-scale',
    ]);
    expect(text.sharedContent.sections.map((section) => section.heading)).toContain('When to use');
    expect(text.sharedContent.sections.map((section) => section.heading)).toContain('When not to use');
    expect(text.frameworkContent.sections.map((section) => section.heading)).toEqual([
      'React setup', 'Semantic colors and custom themes', 'Choosing a semantic host',
    ]);
    expect(text.frameworkContent.sections.find((section) => section.heading === 'React setup')?.blocks
      .some((block) => block.type === 'code' && block.language === 'tsx' &&
        block.text.includes('<Text as="h2" variant="heading-md">'))).toBe(true);
    expect(text.frameworkContent.sections.find((section) => section.heading === 'Choosing a semantic host')?.blocks
      .some((block) => block.type === 'paragraph' && block.text.includes('as="h2"'))).toBe(true);
    for (const example of examples) {
      expect(example.sourcePath.endsWith('/react.tsx')).toBe(true);
      expect(example.source).toContain("from '@vyrnforge/react/text'");
      expect(example.source).not.toMatch(/\\bstyle\\s*=\\s*(?:\\{|["'])/);
      await expect(transform(example.source, {
        loader: 'tsx', format: 'esm', jsx: 'automatic', target: 'es2022',
      })).resolves.toHaveProperty('code');
    }
    const scale = examples.find((example) => example.id === 'text/type-scale');
    const roles = [
      'display-lg', 'display-md', 'display-sm',
      'heading-lg', 'heading-md', 'heading-sm', 'heading-xs',
      'title-lg', 'title-md', 'title-sm', 'body-lg', 'body-md', 'body-sm',
      'label-lg', 'label-md', 'label-sm', 'caption', 'overline',
    ];
    // Compare actual authored specimens, not the size of the expected literal list.
    const specimenRoles = [...scale.source.matchAll(/\bvariant\s*:\s*['"]([^'"]+)['"]/g)]
      .map(([, role]) => role);
    expect(specimenRoles.sort()).toEqual([...roles].sort());
    const semantic = examples.find((example) => example.id === 'text/semantic-composition');
    for (const host of ['h2', 'p', 'strong', 'blockquote', 'time']) {
      expect(semantic.source).toContain('<Text as="' + host + '"');
    }
  });
});

it('metadata-only additions preserve official references, review status, and unknown fallbacks', () => {
  const catalog = compileNativeDocumentation();
  const input = catalog.componentApiPages.find((item) => item.id === 'input');
  const appShell = catalog.componentApiPages.find((item) => item.id === 'app-shell');
  const reviewRequired = catalog.componentApiPages.find((item) => item.standardReferences?.reviewStatus === 'review-required');

  expect(input.standardReferences.standards).toContainEqual({
    label: 'HTML input',
    url: 'https://html.spec.whatwg.org/multipage/input.html#the-input-element',
  });
  expect(input.standardReferences.criteria).toContainEqual({
    id: '3.3.2',
    label: 'Labels or Instructions',
    url: 'https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions',
  });
  expect(appShell.standardReferences.nativeBaseline).toContain('authored header');
  expect(appShell.standardReferences.standards.some((item) => item.label.startsWith('HTML'))).toBe(false);
  expect(reviewRequired).toBeDefined();

  const unknown = deriveAccessibilityReferences({
    nativeBaseline: { kind: 'structural', reference: 'consumer-specific landmarks' },
    wcag: { target: '2.3 AA', status: 'review-required', criteria: ['9.9.9'] },
    reviewStatus: 'review-required',
  });
  expect(unknown.criteria).toEqual([{ id: '9.9.9', label: null, url: null }]);
  expect(unknown.standards.some((item) => item.label === 'WCAG 2.3 AA (target)' && item.url === null)).toBe(true);
  expect(unknown.reviewStatus).toBe('review-required');
  expect(deriveAccessibilityReferences(null)).toBeNull();
});

// The focus reference describes the actual source rule, not a fabricated computed value.
it('Button Atlas focus rule is derived from canonical Web CSS', () => {
  const button = compileFrameworkDocumentation('react').componentCatalog.find(component => component.id === 'button');
  expect(button.atlas.focusRule.declarations.outline).toBe('2px solid var(--vf-color-focus-ring)');
  expect(button.atlas.focusRule.declarations['outline-offset']).toBe('1px');
});


it('compiles shared Atlas profiles and semantic part targets without framework-specific models', () => {
  const react=documentationModel('react'), native=documentationModel('native-web');
  for (const id of ['input','switch','tabs','combobox']) {
    const unit=react.componentCatalog.find(entry=>entry.id===id);
    const sibling=native.componentCatalog.find(entry=>entry.id===id);
    expect(unit.atlas.profile).toBe('box');
    expect(unit.atlas).toEqual(sibling.atlas);
    expect(unit.atlas.styles.flatMap(group=>group.properties).map(entry=>entry.property)).toContain('padding-inline-start');
    expect(JSON.parse(JSON.stringify(unit.atlas))).toEqual(unit.atlas);
  }
  expect(react.componentCatalog.find(entry=>entry.id==='tabs').atlas.parts.find(part=>part.id==='tab').target.repeat).toBe(true);
  expect(react.componentCatalog.find(entry=>entry.id==='combobox').atlas.parts.find(part=>part.id==='popup').target.surface).toBe('top-layer');
});


it('retains source-backed Atlas part token candidates in the portable model', () => {
  const react=documentationModel('react');
  const thumb=react.componentCatalog.find(unit=>unit.id==='switch').atlas.parts.find(part=>part.id==='thumb');
  expect(thumb.tokens).toContain('--vf-switch-thumb-size');
  const tab=react.componentCatalog.find(unit=>unit.id==='tabs').atlas.parts.find(part=>part.id==='tab');
  expect(tab.tokens).toContain('--vf-control-height-md');
});


it('compiles semantic anatomy overview annotations with part references', () => {
  const react=documentationModel('react'),native=documentationModel('native-web');
  for(const id of ['input','switch','tabs','combobox']){
    const unit=react.componentCatalog.find(entry=>entry.id===id);
    expect(unit.atlas.overview.length).toBeGreaterThanOrEqual(4);
    expect(unit.atlas.overview).toEqual(native.componentCatalog.find(entry=>entry.id===id).atlas.overview);
    for(const note of unit.atlas.overview)expect(unit.atlas.parts.some(part=>part.id===note.part)).toBe(true);
  }
  expect(react.componentCatalog.find(entry=>entry.id==='switch').atlas.overview.find(note=>note.kind==='travel').relatedPart).toBe('thumb');
});


it('projects direct framework component references without conflating authoring suggestions', () => {
  const react=documentationModel('react');
  const button=react.componentCatalog.find(entry=>entry.id==='button');
  const combo=react.componentCatalog.find(entry=>entry.id==='combobox');
  expect(button.componentRelations).toEqual([]);
  expect(combo.componentRelations.map(edge=>edge.target).sort()).toEqual(['component:chip','component:icon','component:loading','component:tag-group','component:text-field']);
  expect(combo.componentRelations.every(edge=>edge.ports.includes('react'))).toBe(true);
  expect(JSON.parse(JSON.stringify(combo.componentRelations))).toEqual(combo.componentRelations);
});
