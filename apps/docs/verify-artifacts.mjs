import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';

// Check the actual generated artifact, not a duplicate renderer or a browser
// session. The current channel and compiler model are supplied by the build.
const read = file => readFileSync(file, 'utf8');
const json = file => JSON.parse(read(file));
const sorted = values => [...values].sort();
const routeFile = (root, route) => path.join(root, route, 'index.html');

export function verifyNativeDocumentationArtifacts(channelRoot, model) {
  const root = path.join(channelRoot, 'native-web');
  const manifest = json(path.join(channelRoot, 'site-manifest.json'));
  const pages = [...model.showcasePages, ...model.apiPages];
  const foundationRoutes = model.foundationPages.map(page => page.route);
  const catalogRoutes = ['', 'components/', 'patterns/', 'api/components/', 'api/patterns/'];
  const shellRoutes = [...new Set([...catalogRoutes, ...foundationRoutes, ...pages.map(page => page.route)])];
  const styles = ['text.css', 'code.css', 'layout.css', 'search-field.css'].map(asset => {
    const specifier = '@vyrnforge/web/styles/' + asset;
    const style = model.shellStyles.find(entry => entry.specifier === specifier);
    assert.ok(style, 'Missing public shell style ' + specifier);
    return style;
  });
  for (const route of shellRoutes) {
    const html = read(routeFile(root, route));
    for (const style of styles) {
      assert.ok(html.includes(style.assetPath.replace(/^\//, '')), route + ': missing ' + style.specifier);
    }
    assert.match(html, /<search\b[^>]*data-vf-search-field-root/, route + ': native search landmark');
    assert.match(html, /data-vf-input data-vf-search-field-input data-vf-docs-search\b/, route + ': public search input');
    assert.match(html, /data-vf-search-field-clear data-vf-docs-search-clear\b/, route + ': public search clear');
    assert.match(html, /data-vf-docs-search-status role="status"/, route + ': search status');
    // Scope this check to the search itself: a component guide can legitimately
    // contain a combobox specimen elsewhere in the document.
    const search = html.match(/<search\b[^>]*data-vf-search-field-root[\s\S]*?<\/search>/)?.[0];
    assert.ok(search, route + ': complete search region');
    assert.doesNotMatch(search, /role="combobox"/, route + ': search is not a combobox');
  }

  assert.deepEqual(sorted(manifest.pages.map(page => page.slug)), sorted(model.showcasePages.map(page => page.route)),
    'Native showcase manifest must represent the compiler catalog');
  for (const guide of manifest.pages) {
    const html = read(routeFile(root, guide.slug));
    assert.match(html, /class="vf-docs-article"[^>]*\bdata-vf-flow\b/, guide.slug + ': public article layout');
    if (html.includes('data-vf-docs-accessibility')) {
      assert.match(html, /class="vf-docs-standards"[^>]*\bdata-vf-flow\b/, guide.slug + ': standards layout');
      assert.match(html, /class="vf-docs-standards-primary"[^>]*\bdata-vf-flow\b/, guide.slug + ': standards links');
    }
    if (guide.kind !== 'pattern') {
      if (guide.examples.length) assert.match(html, /class="vf-docs-example-header"[^>]*\bdata-vf-flow\b/, guide.slug + ': example layout');
      assert.match(html, /<ol\b[^>]*\bdata-vf-flow\b/, guide.slug + ': contents layout');
    }
  }
  for (const route of foundationRoutes) {
    assert.match(read(routeFile(root, route)), /class="vf-docs-article"[^>]*\bdata-vf-flow\b/, route + ': public article layout');
  }

  for (const page of pages) {
    const html = read(routeFile(root, page.route));
    const refs = page.standardReferences;
    assert.equal([...html.matchAll(/data-vf-docs-accessibility\b/g)].length, refs ? 1 : 0,
      page.route + ': evidence disclosure must follow product metadata');
    const duplicateHeadings = [...html.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)]
      .map(match => match[1]).filter(heading => /^(?:(?:React|Native Web|Semantic layout and) )?accessibility(?:$|[ ,:])/i.test(heading));
    assert.deepEqual(duplicateHeadings, [], page.route + ': duplicate accessibility heading');
    if (!refs) continue;
    assert.match(html, /<h1[^>]*>[^<]*<\/h1>\s*<details[^>]*data-vf-docs-standards-disclosure[^>]*><summary>Accessibility standards<\/summary>/,
      page.route + ': title-adjacent native disclosure');
    assert.ok(html.includes('Always test accessibility in your own application.'), page.route + ': truthful accessibility guidance');
    assert.ok(!html.includes('Mapping status:'), page.route + ': internal status must not leak');
    if (refs.criteria.length) {
      assert.ok(html.includes('<summary>WCAG requirements (' + refs.criteria.length + ')</summary>'), page.route + ': WCAG criteria count');
    }
    for (const reference of [...refs.standards, ...refs.criteria]) {
      if (reference.url) assert.ok(html.includes('href="' + reference.url + '"'), page.route + ': missing ' + reference.url);
    }
    if (refs.reviewStatus === 'review-required') {
      assert.ok(html.includes('Accessibility still needs review.'), page.route + ': review limitation');
    }
  }
  assert.ok(pages.some(page => page.standardReferences), 'Expected real product accessibility metadata');
  for (const route of [...catalogRoutes, ...foundationRoutes]) {
    assert.ok(!read(routeFile(root, route)).includes('data-vf-docs-accessibility'), route + ': no fabricated component evidence');
  }

  // Representative public typography and layout composition. Exact spacing and
  // arbitrary historical example counts are not part of this contract.
  const button = read(routeFile(root, 'components/button/'));
  for (const hook of ['data-vf-code-block', '<code data-vf-code>', 'data-vf-text-variant="overline"',
    'data-vf-text-variant="body-lg"', 'data-vf-flow']) {
    assert.ok(button.includes(hook), 'Native Button guide missing ' + hook);
  }
  for (const route of ['foundations/styling/', 'api/components/button/']) {
    assert.ok(read(routeFile(root, route)).includes('<code data-vf-code>'), route + ': public Code semantics');
  }
  assert.match(read(routeFile(root, '')), /data-vf-flow data-vf-flow-direction="inline"/, 'Native home composition');
  process.stdout.write('Native documentation artifact contracts: passed\n');
}

export function verifyReactDocumentationArtifacts(outRoot, channel, model, nativeModel) {
  const root = path.join(outRoot, channel, 'react');
  const manifest = json(path.join(root, 'site-manifest.json'));
  assert.equal(manifest.framework, 'react');
  assert.equal(manifest.source, 'Product Graph public React surface');
  const routes = new Map(manifest.routes.map(({ route, view }) => [route, view]));
  assert.equal(routes.size, manifest.routes.length, 'Duplicate React route');
  for (const page of model.apiPages) {
    assert.ok(routes.has(page.route) && routes.get(page.route) !== 'unavailable', page.route + ': public API unavailable');
    const html = read(routeFile(root, page.route));
    for (const entrypoint of page.publicEntrypoints) assert.ok(html.includes(entrypoint), page.route + ': missing ' + entrypoint);
  }
  for (const page of [...nativeModel.foundationPages, ...nativeModel.showcasePages, ...nativeModel.apiPages]) {
    assert.ok(routes.has(page.route), page.route + ': missing React page or explicit unavailable state');
  }
  for (const route of ['', 'foundations/tokens/', 'foundations/themes/', 'foundations/theme-builder/',
    'foundations/color/', 'foundations/dark-mode/', 'foundations/right-to-left/', 'foundations/styling/',
    'utilities/overlay/', 'utilities/motion/', 'icons/']) {
    assert.ok(routes.has(route) && routes.get(route) !== 'unavailable', route + ': missing published documentation destination');
  }
  for (const page of manifest.apiOnlyGuides) {
    const html = read(routeFile(root, page.apiRoute));
    assert.ok(html.includes('An interactive guide has not yet been rendered'), page.apiRoute + ': truthful guide availability');
    assert.ok(!html.includes('data-vf-docs-component-playground'), page.apiRoute + ': no fabricated interactive guide');
  }
  for (const [route] of routes) {
    const html = read(routeFile(root, route));
    for (const hook of ['data-vf-app-shell', 'data-vf-side-nav', 'id="vf-react-root"',
      'id="vf-react-page-data"', 'react-reference.js', '@vyrnforge/react/button']) {
      assert.ok(html.includes(hook), route + ': missing SSR shell hook ' + hook);
    }
  }

  // The manifest has legacy named projections. Verify their actual content
  // against Product Graph instead of keeping another list of example IDs,
  // source paths and component counts. Preserve the guide-only boundary.
  const owners = [
    manifest.button, manifest.layout, manifest.buttonGroup, manifest.toggle, manifest.toggleGroup,
    manifest.icon, manifest.divider, manifest.list, manifest.backdrop, manifest.loading, manifest.chip,
    manifest.badge, manifest.avatar, manifest.image, ...manifest.fields, ...manifest.feedback,
    ...Object.values(manifest.typography), ...Object.values(manifest.selection),
  ];
  const pairs = examples => examples.map(({ id, sourcePath }) => id + '\0' + sourcePath).sort();
  for (const entry of owners) {
    assert.ok(entry && Array.isArray(entry.examples), 'Missing published guide projection');
    const owner = model.publicCatalog.find(unit => entry.guideRoute
      ? unit.showcaseRoute === entry.guideRoute
      : unit.id === entry.examples[0]?.id.split('/')[0]);
    assert.ok(owner, 'Unowned React guide: ' + (entry.guideRoute ?? entry.examples[0]?.id));
    assert.deepEqual(pairs(entry.examples), pairs(owner.examples), owner.id + ': example source projection');
    assert.deepEqual(sorted(entry.publicEntrypoints), sorted(owner.publicEntrypoints), owner.id + ': public entrypoints');
    for (const field of ['sharedSourcePath', 'frameworkSourcePath', 'guideRoute', 'apiRoute', 'guideOnly']) {
      if (!(field in entry)) continue;
      const expected = field === 'guideRoute' ? owner.showcaseRoute : owner[field];
      assert.equal(entry[field], expected, owner.id + ': ' + field);
    }
    for (const route of [entry.guideRoute, entry.apiRoute].filter(Boolean)) {
      assert.ok(routes.has(route) && routes.get(route) !== 'unavailable', route + ': published guide unavailable');
    }
  }

  // Verify actual executable example assets for the audited independent
  // bundles, including the typography compatibility routes.
  for (const entry of [manifest.list, manifest.divider, manifest.icon, manifest.chip,
    manifest.badge, manifest.avatar, manifest.image, ...Object.values(manifest.typography)]) {
    for (const example of entry.examples) {
      const [id, slug] = example.id.split('/');
      const typography = ['text', 'code', 'kbd'].includes(id);
      const route = typography
        ? 'examples/typography/' + id + (slug === 'basic' ? '/' : '/' + slug + '/')
        : 'examples/' + example.id + '/';
      const asset = typography
        ? 'react-typography-' + id + (slug === 'basic' ? '' : '-' + slug)
        : 'react-' + example.id.replace('/', '-');
      const html = read(routeFile(root, route));
      for (const extension of ['.js', '.css']) {
        const name = asset + extension;
        assert.ok(html.includes(name), route + ': missing example asset ' + name);
        assert.ok(statSync(path.join(outRoot, 'assets', name)).isFile(), route + ': missing built file ' + name);
      }
    }
  }
  for (const id of ['button', 'toggle-button', 'toggle-group', 'split-button', 'button-group']) {
    const owner = model.publicCatalog.find(entry => entry.id === id);
    assert.ok(owner?.studio.configuration, 'Missing Studio configuration: ' + id);
    assert.ok(read(routeFile(root, owner.showcaseRoute)).includes('data-vf-docs-family-studio'), id);
    assert.deepEqual(owner.examples, [], id + ' should use Studio only');
  }
  assert.ok(read(routeFile(root, 'components/button/')).includes('assets/docs.css'));
  const docsCss = read(path.join(outRoot, 'assets', 'docs.css'));
  assert.ok(!docsCss.includes('[data-vf-search-field-clear]'), 'Docs must not restyle public SearchField clear');
  assert.ok(!docsCss.includes('.vf-docs-icon-grid [data-vf-button]'), 'Icon grid must not restyle public Button');
  assert.ok(docsCss.includes('[data-vf-docs-icon-card]'), 'Docs-owned icon presentation missing');
  for (const route of ['examples/typography/text/', 'examples/list/rich/']) {
    const html = read(routeFile(root, route));
    assert.ok(!html.includes('docs.css') && html.includes('vyrnforge-web/'), route + ': independent example must use public CSS');
  }
  process.stdout.write('React documentation artifact contracts: passed\n');
}
