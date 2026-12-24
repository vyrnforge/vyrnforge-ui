import { describe, expect, it } from 'vitest';
import { normalizeGalleryPresentation } from './gallery-presentation.mjs';
import { transform } from 'esbuild';
import { compileNativeDocumentation } from './native-documentation.mjs';
import { deriveAccessibilityReferences } from './standard-references.mjs';
import { compileFrameworkDocumentation, projectGenericGuideRoutes, projectRenderedDocumentationCatalog, parseMarkdownDocument } from './framework-documentation.mjs';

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

    expect(button.studio.configuration.fields.map(field => field.key)).toContain('variant');
    expect(button.sharedContent.sections.some(section => section.heading === 'Developer Studio')).toBe(true);
  });

  it('uses one guide and Studio per migrated component without framework-local docs', () => {
    const model = documentationModel('react');
    for (const id of ['button', 'toggle-button', 'toggle-group', 'split-button', 'text', 'code', 'kbd', 'image', 'icon', 'input', 'textarea']) {
      const owner = model.componentCatalog.find(unit => unit.id === id);
      expect(owner, id).toMatchObject({
        sharedSourcePath: expect.stringContaining('/' + id + '/docs/index.md'),
        frameworkSourcePath: null, frameworkContent: null, gallery: null,
        showcaseRoute: 'components/' + id + '/', showcaseAvailable: true, apiAvailable: true,
      });
      expect(owner.studio.configuration, id).toBeTruthy();
    }
  });

  it('loads Image measurements from the same owner as the interactive recipe', () => {
    const image = documentationModel('react').componentCatalog.find(owner => owner.id === 'image');
    expect(image.measurements.sourcePath.replaceAll('\\', '/')).toMatch(/image\/studio\/measurements\.json$/);
    expect(image.measurements.rootSelector).toBe('[data-vf-image]');
  });

  it('discovers Button Studio without standalone example routes', () => {
    const button = documentationModel('react').componentCatalog.find(owner => owner.id === 'button');
    expect(button.examples).toEqual([]);
    expect(button.measurements.sourcePath.replaceAll('\\','/')).toContain('button/studio/measurements.json');
    const fields = button.studio.configuration.fields;
    expect(fields.find(field => field.key === 'variant').options.map(option => option.value))
      .toEqual(['solid', 'soft', 'outline', 'ghost', 'text']);
    expect(fields.find(field => field.key === 'size').options.map(option => option.value))
      .toEqual(['inherit', 'xs', 'sm', 'md', 'lg', 'xl']);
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
      if (framework === 'react') {
        for (const owner of [group, toggle, ...model.componentCatalog.filter(unit => ['split-button','toggle-group'].includes(unit.id))]) {
          expect(owner.showcaseAvailable, owner.id).toBe(true);
          expect(owner.studio.configuration.fields.length, owner.id).toBeGreaterThan(0);
          expect(owner.examples, owner.id).toEqual([]);
        }
      } else {
        expect(group.examples.map(example => example.id).sort()).toEqual([
          'button-group/horizontal', 'button-group/icons', 'button-group/separate', 'button-group/vertical',
        ]);
        for (const example of group.examples) {
          expect(group.sharedContent.sections.some(section => section.heading === example.documentationSection)).toBe(true);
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
      expect(product.examples).toHaveLength(1);
      const example = product.examples[0];
      expect(example.sourcePath).toBe(`product/components/typography/${id}/examples/basic/react.tsx`);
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
    expect(text.sharedContent).toEqual(native.componentCatalog.find(owner => owner.id === 'text').sharedContent);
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
    expect(text.sharedContent.sections.map(section => section.heading)).toContain('Semantic colors and custom themes');
    expect(text.sharedContent.sections.find((section) => section.heading === 'Choosing a semantic host')?.blocks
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

it('projects direct framework component references without conflating authoring suggestions', () => {
  const react=documentationModel('react');
  const button=react.componentCatalog.find(entry=>entry.id==='button');
  const combo=react.componentCatalog.find(entry=>entry.id==='combobox');
  expect(button.componentRelations).toEqual([]);
  expect(button).not.toHaveProperty('atlas');
  expect(combo).not.toHaveProperty('atlas');
  expect(combo.componentRelations.map(edge=>edge.target).sort()).toEqual(['component:chip','component:icon','component:tag-group','component:text-field','pattern:loading']);
  expect(combo.componentRelations.every(edge=>edge.ports.includes('react'))).toBe(true);
  expect(JSON.parse(JSON.stringify(combo.componentRelations))).toEqual(combo.componentRelations);
});

it('compiles portable live measurement models separately from direct component references',()=>{
  const react=documentationModel('react'), native=documentationModel('native-web');
  for(const id of ['button','input','switch','tabs','combobox','checkbox','avatar','radio','badge','chip','toggle-button','textarea','text-field','number-field','native-select','select','slider','rating','divider','list','skeleton','progress','backdrop','status-indicator','alert','toast','dialog','alert-dialog','drawer','tooltip','menu','context-menu','menubar','side-nav','pagination','app-shell','text','code','kbd','icon','image','layout','toggle-group','range-slider','segmented-control','listbox','multi-select','tag-group','split-button','toolbar',"color-picker","file-uploader","otp-field","password-field","search-field","carousel","accordion","disclosure","split-panel","popover","preview-card","file-input","link"]) {
    const unit=react.componentCatalog.find(entry=>entry.id===id);
    expect(unit.measurements).toEqual(native.componentCatalog.find(entry=>entry.id===id).measurements);
    expect(unit.measurements.unit).toBe('component:'+id);
    expect(unit.measurements).not.toHaveProperty('relationships');
    expect(unit.measurements.styles.length).toBeGreaterThan(0);
  }
  for (const id of ['checkbox', 'radio']) {
    const root = react.componentCatalog.find(entry => entry.id === id).measurements.parts.find(part => part.id === 'root');
    expect(root.tokens).toEqual(expect.arrayContaining(['--vf-space-lg', '--vf-space-xs', '--vf-color-focus-ring']));
  }
  const loading=react.patternCatalog.find(entry=>entry.id==='loading');
  expect(loading.measurements.unit).toBe('pattern:loading');
  expect(loading.measurements).toEqual(native.patternCatalog.find(entry=>entry.id==='loading').measurements);
});

describe('Conceptual component families', () => {
  it('derives Button family guides from real framework catalog owners without changing public routes', () => {
    for (const framework of ['native-web', 'react']) {
      const model = documentationModel(framework);
      const family = model.componentFamilies.find(entry => entry.id === 'button');
      expect(family.canonical).toBe('component:button');
      expect(family.members.map(member => member.unit)).toEqual([
        'component:button', 'component:toggle-button', 'pattern:button-group',
        'component:toggle-group', 'component:split-button',
      ]);
      for (const member of family.members) {
        const owner = model.publicCatalog.find(entry => entry.kind + ':' + entry.id === member.unit);
        const apiOnly = framework === 'native-web' && ['component:toggle-group', 'component:split-button'].includes(member.unit);
        expect(member.pageKind).toBe(apiOnly ? 'api' : 'showcase');
        expect(member.route).toBe(apiOnly ? owner.apiRoute : owner.showcaseRoute);
        expect(apiOnly ? owner.apiAvailable : owner.showcaseAvailable).toBe(true);
      }
      expect(model.componentApiPages.find(page => page.id === 'toggle-button').route)
        .toBe('api/components/toggle-button/');
      expect(model.patternCatalog.find(page => page.id === 'button-group').apiAvailable).toBe(false);
      expect(model.componentDiscoveryCatalog.map(owner => owner.id)).toContain('button');
      for (const id of ['toggle-button', 'toggle-group', 'split-button']) {
        expect(model.componentDiscoveryCatalog.map(owner => owner.id)).not.toContain(id);
        expect(model.componentCatalog.map(owner => owner.id)).toContain(id);
      }
      expect(model.patternDiscoveryCatalog.map(owner => owner.id)).not.toContain('button-group');
      expect(model.patternCatalog.map(owner => owner.id)).toContain('button-group');
    }
  });
});

describe('Modal and anchored-overlay families', () => {
  it('groups real available routes without conflating decorative and modal behavior', () => {
    const expected = {
      'modal-surfaces': ['dialog', 'alert-dialog', 'drawer', 'backdrop'],
      'anchored-overlays': ['popover', 'tooltip', 'preview-card'],
    };
    for (const framework of ['native-web', 'react']) {
      const model = documentationModel(framework);
      for (const [id, ids] of Object.entries(expected)) {
        const family = model.componentFamilies.find(entry => entry.id === id);
        expect(family.canonical).toBe('component:' + ids[0]);
        expect(family.members.map(member => member.unit)).toEqual(ids.map(id => 'component:' + id));
        for (const member of family.members) {
          const owner = model.componentCatalog.find(entry => 'component:' + entry.id === member.unit);
          expect(member.route).toBe(owner.showcaseAvailable ? owner.showcaseRoute : owner.apiRoute);
          expect(member.pageKind).toBe(owner.showcaseAvailable ? 'showcase' : 'api');
          if (framework === 'react') expect(member.pageKind).toBe('showcase');
          expect(model.componentApiPages.some(page => page.id === owner.id)).toBe(true);
        }
        expect(model.componentDiscoveryCatalog.filter(owner => ids.includes(owner.id)).map(owner => owner.id)).toEqual([ids[0]]);
      }
    }
  });
});

describe('Input and field family', () => {
  it('uses Studio for React fields and publishes traceable WCAG mappings and responsibilities', () => {
    const model = documentationModel('react');
    const family = model.componentFamilies.find(entry => entry.id === 'input-field');
    for (const member of family.members.filter(entry => ['component:input', 'component:textarea'].includes(entry.unit))) {
      const owner = model.componentCatalog.find(entry => 'component:' + entry.id === member.unit);
      expect(owner.examples, member.unit).toEqual([]);
      expect(owner.studio.exampleFrame.forms, member.unit).toBe(false);
      expect(owner.accessibility.wcag.target, member.unit).toBe('2.2 AA');
      const references = owner.standardReferences;
      expect(references.ownership.library.length, member.unit).toBeGreaterThan(0);
      expect(references.ownership.consumer.length, member.unit).toBeGreaterThan(0);
      expect(references.evidence.assistiveTechnology, member.unit).toBeTruthy();
      const criteria = references.criteria.map(item => item.id);
      expect(criteria, member.unit).toEqual(expect.arrayContaining([
        '1.3.1', '1.4.3', '1.4.10', '1.4.11', '2.1.1', '2.4.7', '2.4.11', '2.5.3', '2.5.8', '3.3.2', '4.1.2',
      ]));
      expect(references.criteria.filter(item => !item.label || !item.url), member.unit).toEqual([]);
    }
    const native = documentationModel('native-web');
    for (const id of ['input', 'textarea', 'text-field']) {
      const owner = native.componentCatalog.find(entry => entry.id === id);
      expect(owner.examples.some(example => example.id === id + '/basic'), id).toBe(true);
    }
  });

  it('retains distinct native controls and compound field APIs with accurate framework routes', () => {
    const ids = ['input', 'textarea', 'text-field', 'password-field', 'search-field', 'number-field', 'otp-field'];
    for (const framework of ['native-web', 'react']) {
      const model = documentationModel(framework);
      const family = model.componentFamilies.find(entry => entry.id === 'input-field');
      expect(family.canonical).toBe('component:input');
      expect(family.members.map(member => member.unit)).toEqual(ids.map(id => 'component:' + id));
      for (const member of family.members) {
        const owner = model.componentCatalog.find(entry => 'component:' + entry.id === member.unit);
        expect(member.route).toBe(owner.showcaseAvailable ? owner.showcaseRoute : owner.apiRoute);
        expect(member.pageKind).toBe(owner.showcaseAvailable ? 'showcase' : 'api');
        expect(model.componentApiPages.some(page => page.id === owner.id)).toBe(true);
        if (framework === 'react') expect(member.pageKind).toBe('showcase');
      }
      expect(model.componentDiscoveryCatalog.filter(owner => ids.includes(owner.id)).map(owner => owner.id)).toEqual(['input']);
      for (const id of ['combobox', 'select', 'native-select', 'file-input', 'color-picker']) {
        expect(family.members.some(member => member.unit === 'component:' + id)).toBe(false);
        expect(model.componentCatalog.some(owner => owner.id === id)).toBe(true);
      }
    }
  });
});

describe('Collection selection family', () => {
  it('prefers the native picker and preserves distinct committed selection and editable query contracts', () => {
    const ids = ['native-select', 'select', 'combobox', 'multi-select', 'listbox'];
    for (const framework of ['native-web', 'react']) {
      const model = documentationModel(framework);
      const family = model.componentFamilies.find(entry => entry.id === 'collection-selection');
      expect(family.canonical).toBe('component:native-select');
      expect(family.members.map(member => member.unit)).toEqual(ids.map(id => 'component:' + id));
      expect(family.members.find(member => member.unit === 'component:combobox').purpose).toContain('Autocomplete');
      expect(model.componentCatalog.some(owner => owner.id === 'autocomplete')).toBe(false);
      for (const member of family.members) {
        const owner = model.componentCatalog.find(entry => 'component:' + entry.id === member.unit);
        expect(member.route).toBe(owner.showcaseAvailable ? owner.showcaseRoute : owner.apiRoute);
        expect(member.pageKind).toBe(owner.showcaseAvailable ? 'showcase' : 'api');
        expect(model.componentApiPages.some(page => page.id === owner.id)).toBe(true);
        if (framework === 'react') expect(member.pageKind).toBe('showcase');
      }
      expect(model.componentDiscoveryCatalog.filter(owner => ids.includes(owner.id)).map(owner => owner.id)).toEqual(['native-select']);
    }
  });
});

describe('Choice controls family', () => {
  it('preserves native independent and exclusive choice semantics and guide-only groups', () => {
    const ids = ['checkbox', 'radio', 'switch', 'segmented-control'];
    const patterns = ['checkbox-group', 'radio-group'];
    for (const framework of ['native-web', 'react']) {
      const model = documentationModel(framework);
      const family = model.componentFamilies.find(entry => entry.id === 'choice-controls');
      expect(family.canonical).toBe('component:checkbox');
      expect(family.members.map(member => member.unit)).toEqual([...ids.map(id => 'component:' + id), ...patterns.map(id => 'pattern:' + id)]);
      for (const member of family.members) {
        const [kind, id] = member.unit.split(':');
        const owner = (kind === 'pattern' ? model.patternCatalog : model.componentCatalog).find(entry => entry.id === id);
        if (kind === 'pattern') {
          expect(owner.apiAvailable).toBe(false);
        } else {
          expect(member.route).toBe(owner.showcaseAvailable ? owner.showcaseRoute : owner.apiRoute);
          expect(member.pageKind).toBe(owner.showcaseAvailable ? 'showcase' : 'api');
          expect(model.componentApiPages.some(page => page.id === id)).toBe(true);
        }
      }
      expect(model.componentDiscoveryCatalog.filter(owner => ids.includes(owner.id)).map(owner => owner.id)).toEqual(['checkbox']);
      expect(model.patternDiscoveryCatalog.filter(owner => patterns.includes(owner.id))).toEqual([]);
    }
  });
});

describe('Portable Studio page projection', () => {
  it('derives canonical family specimens and focused pages for every framework without renderer knowledge', () => {
    for (const framework of ['native-web','react','angular','vue','elements']) {
      const model = documentationModel(framework);
      expect(model.studioPages.map(page => page.route)).toEqual(model.showcasePages.map(page => page.route));
      for (const page of model.studioPages) {
        expect(page.current.route).toBe(page.route);
        const family = model.componentFamilies.find(entry => entry.canonical === page.current.unit);
        if (family) {
          expect(page.family.id).toBe(family.id);
          expect(page.family.members.map(member => member.unit)).toEqual(family.members.filter(member => member.pageKind === 'showcase').map(member => member.unit));
        } else expect(page.family).toBeNull();
      }
      expect(JSON.parse(JSON.stringify(model.studioPages))).toEqual(model.studioPages);
    }
    const model = documentationModel('react');
    expect(model.studioPages.find(page => page.current.unit === 'component:slider').family.members.map(member => member.unit)).toEqual(['component:slider','component:range-slider','component:rating']);
    expect(model.studioPages.find(page => page.current.unit === 'component:rating').family).toBeNull();
    const choice = model.studioPages.find(page => page.current.unit === 'component:checkbox');
    expect(choice.current.propertyContracts.shared.map(item => item.contract.id)).toContain('geometry.control-size');
    expect(choice.current.propertyContracts.local.map(item => item.key)).toContain('selection');
    expect(choice.current.propertyContracts.shared.map(item => item.contract.id)).not.toContain('geometry.surface-radius');
    expect(choice.current.configuration.fields.find(field=>field.key==='size')).toEqual({kind:'choice',key:'size',label:'Size',default:'inherit',visual:'control-size',options:[{value:'inherit',label:'Default'},...['sm','md','lg'].map(value=>({value,label:value}))]});
    expect(choice.family.members.find(member=>member.unit==='component:radio').configuration.fields.find(field=>field.key==='size')).toEqual(choice.current.configuration.fields.find(field=>field.key==='size'));
    expect(choice.family.members.find(member => member.unit === 'pattern:checkbox-group').exampleFrame).toEqual({ forms: true, size: 'tall' });
    expect(model.studioPages.find(page => page.current.unit === 'component:button').family.members.find(member => member.unit === 'pattern:button-group').exampleFrame).toEqual({ forms: false, size: 'regular' });
  });
});

describe('Product-owned example frame capabilities', () => {
  it('projects form-enabled previews without broadening the default sandbox', () => {
    const model = documentationModel('react');
    for (const id of ["text-field","number-field","native-select","select","combobox","multi-select","file-uploader","password-field","otp-field","search-field","file-input"]) {
      expect(model.componentCatalog.find(unit => unit.id === id).studio.exampleFrame.forms, id).toBe(true);
    }
    expect(model.componentCatalog.find(unit => unit.id === 'tooltip').studio.exampleFrame.forms).toBe(false);
  });
});

describe('Generic guide route projection', () => {
  it('uses actual showcase/API routes and never fabricates a pattern API', () => {
    const model = documentationModel('react');
    const units = ['component:range-slider', 'component:dialog', 'pattern:checkbox-group'];
    const projected = projectGenericGuideRoutes(model, units);
    expect(projected.map(page => page.route).sort()).toEqual([...model.showcasePages, ...model.apiPages]
      .filter(page => units.includes(page.kind + ':' + page.id)).map(page => page.route).sort());
    expect(projected.filter(page => page.guideUnit === 'pattern:checkbox-group').map(page => page.view)).toEqual(['checkbox-group']);
    expect(projected.find(page => page.view === 'dialog-api').route).toBe('api/components/dialog/');
    expect(() => projectGenericGuideRoutes(model, ['component:unknown'])).toThrow('Unknown generic guide owner');
    expect(() => projectGenericGuideRoutes(model, ['component:dialog','component:dialog'])).toThrow('Duplicate generic guide owner');
  });
});

describe('Rendered documentation catalog projection', () => {
  it('shares taxonomy and projects each actually rendered guide and API exactly once', () => {
    for (const framework of ['native-web', 'react', 'angular', 'vue', 'elements']) {
      const model = documentationModel(framework);
      const pages = [...model.showcasePages, ...model.apiPages];
      const routes = new Set(pages.map(page => page.route));
      const catalog = projectRenderedDocumentationCatalog(model, routes);
      const topics = [...catalog.groups.flatMap(group => group.items), ...catalog.api];
      expect(topics.map(topic => topic.route).sort()).toEqual([...routes].sort());
      expect(new Set(topics.map(topic => topic.route)).size).toBe(topics.length);
      for (const group of catalog.groups.filter(group => !['other', 'patterns'].includes(group.id))) {
        const category = model.componentCategories.find(entry => entry.id === group.id);
        expect(group.items.every(topic => category.components.includes(topic.id))).toBe(true);
      }
      expect(projectRenderedDocumentationCatalog(model, [])).toEqual({groups:[],api:[]});
    }
  });
  it('labels a rendered API without a rendered guide and does not invent destinations', () => {
    const model = documentationModel('react');
    const catalog = projectRenderedDocumentationCatalog(model, ['api/components/button/', 'components/unknown/']);
    expect(catalog.groups).toEqual([]);
    expect(catalog.api).toHaveLength(1);
    expect(catalog.api[0]).toMatchObject({unit:'component:button',apiOnly:true,route:'api/components/button/'});
  });
});

describe('Portable gallery presentation', () => {
  it('compiles retained source-owned galleries and compact media and typography routes', () => {
    const model = documentationModel('react');
    for (const id of ['badge','divider','layout','list']) {
      const unit = model.componentCatalog.find(entry => entry.id === id);
      expect(unit.gallery, id).toBeTruthy();
      expect(unit.gallery.sections.map(section => section.role)).toEqual(['playground','setup','examples','guidance','reference']);
      expect(unit.showcaseRoute).toBe('components/' + id + '/');
    }
    for (const id of ['image','avatar','text','code','kbd','icon']) {
      const unit = model.componentCatalog.find(entry => entry.id === id);
      expect(unit.gallery, id).toBeNull();
      expect(unit.showcaseRoute).toBe('components/' + id + '/');
      expect(unit.apiAvailable).toBe(true);
      expect(unit.examples.length).toBeGreaterThan(0);
    }
    expect(documentationModel('native-web').componentCatalog.find(unit => unit.id === 'layout').gallery).toBeNull();
  });
  it('rejects unknown authored headings or unsupported gallery metadata', () => {
    const context = {unit:'component:sample',framework:'react',sharedContent:{sections:[{heading:'Usage'}]},frameworkContent:{sections:[{heading:'Setup'}]},examples:[{id:'sample/basic'}]};
    const valid = {schemaVersion:1,eyebrow:'Sample',setup:{headings:['Setup']},guidance:[{source:'shared',headings:['Usage']}],examples:{eager:'basic'}};
    expect(normalizeGalleryPresentation(valid,context).sections[0].id).toBe('react-sample-playground');
    expect(()=>normalizeGalleryPresentation({...valid,setup:{headings:['Missing']}},context)).toThrow('unknown or duplicate framework heading');
    expect(()=>normalizeGalleryPresentation({...valid,examples:{heights:{missing:12}}},context)).toThrow('invalid example presentation');
    expect(()=>normalizeGalleryPresentation({...valid,unknown:true},context)).toThrow('invalid metadata');
  });
});

describe('Remaining conceptual discovery families', () => {
  it('covers each remaining React capability without changing owner or API identity', () => {
    const model = documentationModel('react');
    const units = model.publicCatalog.map(unit => unit.kind + ':' + unit.id);
    const assigned = model.componentFamilies.flatMap(family => family.members.map(member => member.unit));
    expect(new Set(assigned).size).toBe(assigned.length);
    for (const id of ["menus-toolbar","file-selection","disclosure","destination-navigation","feedback","loading-progress","tags-indicators","layout","media-identity","typography"]) {
      const family = model.componentFamilies.find(entry => entry.id === id);
      expect(family, id).toBeTruthy();
      expect(family.members[0].unit).toBe(family.canonical);
      for (const member of family.members) {
        expect(units).toContain(member.unit);
        expect([...model.showcasePages, ...model.apiPages].some(page => page.route === member.route)).toBe(true);
      }
    }
    // The guide reuses the verified React reference, not a new product API.
    const applicationShell = model.componentFamilies.find(family => family.id === 'application-shell');
    expect(applicationShell.members.map(member => member.unit)).toEqual(['component:app-shell','pattern:settings-navigation']);
    const settings = model.patternCatalog.find(owner => owner.id === 'settings-navigation');
    const shell = model.componentCatalog.find(owner => owner.id === 'app-shell');
    const example = shell.examples.find(entry => entry.id === 'app-shell/settings-navigation');
    expect(settings.guideOnly).toBe(true);
    expect(settings.apiAvailable).toBe(false);
    expect(settings.publicEntrypoints).toEqual([]);
    expect(settings.examples).toHaveLength(1);
    expect(settings.examples[0]).toMatchObject({ id: example.id, sourcePath: example.sourcePath, source: example.source, standalone: true, referenceOwner: 'component:app-shell' });
    expect(model.apiPages.some(page => page.id === 'settings-navigation')).toBe(false);
    const studio = model.studioPages.find(page => page.current.unit === 'component:app-shell');
    expect(studio.family.members.find(member => member.unit === 'pattern:settings-navigation').examples[0]).toMatchObject({ id: example.id, source: example.source, standalone: true });
    const native = documentationModel('native-web');
    expect(native.componentFamilies.find(family => family.id === 'application-shell').members.map(member => member.unit))
      .toEqual(['component:app-shell','pattern:settings-navigation']);
    expect(native.patternCatalog.find(owner => owner.id === 'settings-navigation').examples).toEqual([]);
    expect(native.componentCategories.flatMap(group => group.components).sort()).toEqual(native.componentCatalog.map(unit => unit.id).sort());
  });
});


describe('Owner-admitted theme properties', () => {
  it('uses owner declarations and keeps native choice geometry independent of action height and radius', () => {
    const owners = documentationModel('react').componentCatalog;
    const roles = name => owners.find(owner => owner.id === name).studio.themeProperties;
    const tokens = name => roles(name).tokens.map(item => item.name);
    expect(tokens('button')).toContain('--vf-control-radius');
    expect(tokens('button')).toContain('--vf-color-accent-background');
    expect(tokens('input')).toContain('--vf-editor-radius');
    expect(tokens('input')).not.toContain('--vf-text-field-radius');
    expect(tokens('text-field')).toContain('--vf-text-field-radius');
    expect(tokens('checkbox')).toContain('--vf-space-lg');
    expect(tokens('radio')).not.toContain('--vf-control-height-md');
    expect(tokens('radio')).not.toContain('--vf-control-radius');
    expect(tokens('checkbox')).not.toContain('--vf-control-height-md');
    expect(tokens('switch')).toContain('--vf-switch-track-width');
    expect(tokens('switch')).toContain('--vf-control-height-md');
    expect(tokens('switch')).not.toContain('--vf-editor-radius');
    expect(tokens('textarea')).toContain('--vf-textarea-value-font');
    expect(tokens('textarea')).not.toContain('--vf-input-value-font');
    expect(tokens('native-select')).toContain('--vf-editor-value-font');
    expect(tokens('native-select')).not.toContain('--vf-editor-placeholder-font');
    expect(tokens('native-select')).not.toContain('--vf-textarea-value-font');
    expect(tokens('select')).toContain('--vf-color-accent-subtle');
    expect(tokens('select')).toContain('--vf-shadow-popover');
    expect(tokens('select')).not.toContain('--vf-text-field-radius');
    expect(tokens('select')).not.toContain('--vf-input-value-font');
    expect(tokens('combobox')).toContain('--vf-text-field-radius');
    expect(tokens('combobox')).toContain('--vf-input-value-font');
    expect(tokens('combobox')).toContain('--vf-shadow-popover');
    expect(tokens('native-select')).not.toContain('--vf-shadow-popover');
    expect(tokens('number-field')).toContain('--vf-text-field-radius');
    expect(tokens('number-field')).toContain('--vf-control-height-md');
    expect(tokens('slider')).toContain('--vf-slider-track-size');
    expect(tokens('slider')).toContain('--vf-slider-thumb-size');
    expect(tokens('slider')).not.toContain('--vf-rating-gap');
    expect(tokens('rating')).toContain('--vf-rating-gap');
    expect(tokens('rating')).not.toContain('--vf-control-height-md');
    expect(tokens('rating')).not.toContain('--vf-slider-thumb-size');
    expect(roles('avatar').roles).toEqual([]);
    for (const name of ['button','input','text-field','checkbox','radio','switch','textarea','native-select','select','combobox','number-field','slider','rating']) {
      expect(new Set(tokens(name)).size).toBe(tokens(name).length);
      expect(owners.find(owner => owner.id === name).apiAvailable).toBe(true);
    }
  });
});
