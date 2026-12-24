import { measurementProfiles } from './measurement-profiles.mjs';
import { normalizeGalleryPresentation } from './gallery-presentation.mjs';
import { prepareStudioConfiguration, resolveStudioConfiguration } from './studio-configuration.mjs';
import { readFamilyFields } from './family-fields.mjs';
import { projectPropertyContractUsage, projectThemePropertyContracts } from './property-contracts.mjs';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { discoverProductGraph, directComponentReferences } from './product-documentation.mjs';
import { deriveAccessibilityReferences } from './standard-references.mjs';

const repoRoot = path.resolve(fileURLToPath(new URL('../../../', import.meta.url)));

export const documentationFrameworks = Object.freeze({
  'native-web': Object.freeze({
    id: 'native-web',
    label: 'Native Web',
    surface: 'web',
    packageId: 'web',
    exampleKey: 'native-web',
  }),
  react: Object.freeze({ id: 'react', label: 'React', surface: 'react', packageId: 'react', exampleKey: 'react' }),
  angular: Object.freeze({ id: 'angular', label: 'Angular', surface: 'angular', packageId: 'angular', exampleKey: 'angular' }),
  vue: Object.freeze({ id: 'vue', label: 'Vue', surface: 'vue', packageId: 'vue', exampleKey: 'vue' }),
  elements: Object.freeze({ id: 'elements', label: 'Elements', surface: 'elements', packageId: 'elements', exampleKey: 'elements' }),
});

function exists(root, relativePath) {
  return Boolean(relativePath) && existsSync(path.join(root, relativePath));
}

function readJson(root, relativePath) {
  return JSON.parse(readFileSync(path.join(root, relativePath), 'utf8'));
}

function walkFiles(root, relativePath) {
  if (!relativePath) return [];
  const absolute = path.join(root, relativePath);
  if (!existsSync(absolute)) return [];
  const files = [];
  const stack = [absolute];
  while (stack.length) {
    const current = stack.pop();
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const target = path.join(current, entry.name);
      if (entry.isDirectory()) stack.push(target);
      else files.push(path.relative(root, target).replaceAll('\\', '/'));
    }
  }
  return files.sort();
}

function flushParagraph(lines, blocks) {
  if (!lines.length) return;
  blocks.push({ type: 'paragraph', text: lines.join(' ') });
  lines.length = 0;
}

export function parseMarkdownDocument(source) {
  const lines = source.replaceAll('\r\n', '\n').split('\n');
  let title = null;
  const intro = [];
  const sections = [];
  let currentBlocks = intro;
  const paragraph = [];
  let list = null;
  let codeFence = null;

  const flushList = () => {
    if (!list) return;
    currentBlocks.push({ type: 'list', items: list });
    list = null;
  };
  const flush = () => {
    flushParagraph(paragraph, currentBlocks);
    flushList();
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const fence = /^\x60\x60\x60([a-zA-Z0-9+#-]*)\s*$/.exec(line);
    if (codeFence) {
      if (fence) {
        currentBlocks.push({ type: 'code', language: codeFence.language, text: codeFence.lines.join('\n') });
        codeFence = null;
      } else {
        codeFence.lines.push(rawLine);
      }
      continue;
    }
    if (fence) {
      flush();
      codeFence = { language: fence[1], lines: [] };
      continue;
    }
    const titleMatch = /^#\s+(.+)$/.exec(line);
    if (titleMatch) {
      flush();
      title = titleMatch[1].trim();
      continue;
    }
    const sectionMatch = /^##\s+(.+)$/.exec(line);
    if (sectionMatch) {
      flush();
      const section = { heading: sectionMatch[1].trim(), blocks: [] };
      sections.push(section);
      currentBlocks = section.blocks;
      continue;
    }
    const listMatch = /^-\s+(.+)$/.exec(line);
    if (listMatch) {
      flushParagraph(paragraph, currentBlocks);
      list ??= [];
      list.push(listMatch[1].trim());
      continue;
    }
    if (!line) {
      flush();
      continue;
    }
    flushList();
    paragraph.push(line);
  }
  if (codeFence) throw new Error('Unclosed fenced code block in documentation');
  flush();

  if (!title) throw new Error('Documentation content must start with a level-one Markdown heading');
  return { title, intro, sections };
}

function sharedContent(root, component) {
  const sourcePath = component.facets.docs ? `${component.facets.docs}index.md` : null;
  if (!exists(root, sourcePath)) return { sourcePath: null, content: null };
  return {
    sourcePath,
    content: parseMarkdownDocument(readFileSync(path.join(root, sourcePath), 'utf8')),
  };
}

function frameworkContent(root, component, surface) {
  if (!surface || surface.authoringMode !== 'product-unit') return { sourcePath: null, content: null };
  const authoringRoot = surface.authoringPaths[0];
  if (!authoringRoot) return { sourcePath: null, content: null };
  const candidates = [`${authoringRoot}docs/index.md`, `${authoringRoot}docs.md`];
  const sourcePath = candidates.find((candidate) => exists(root, candidate)) ?? null;
  if (!sourcePath) return { sourcePath: null, content: null };
  return {
    sourcePath,
    content: parseMarkdownDocument(readFileSync(path.join(root, sourcePath), 'utf8')),
  };
}

function frameworkExamples(root, component, framework) {
  return component.examples.flatMap(manifest => {
    const adaptation = manifest.adaptations.find(item => item.port === framework.surface && item.published);
    if (!adaptation?.source) return [];
    const documentationSection = manifest.documentationSection ?? null;
    if (documentationSection !== null && (
      typeof documentationSection !== 'string' ||
      !documentationSection.trim() ||
      documentationSection.trim() !== documentationSection
    )) {
      throw new Error(`${component.unitId} example ${manifest.id} has an invalid documentationSection`);
    }
    const sourcePath = adaptation.source;
    if (!exists(root, sourcePath)) {
      throw new Error(`${component.unitId} ${framework.label} example ${manifest.id} points to missing source ${sourcePath}`);
    }
    return [{
      id: component.unitId + '/' + manifest.id,
      title: manifest.title,
      description: manifest.description ?? '',
      documentationSection,
      language: adaptation.language ?? 'text',
      sourcePath,
      source: readFileSync(path.join(root, sourcePath), 'utf8').trim(),
    }];
  });
}

// Referenced examples retain their original product owner and executable route.
// A verified cross-owner example runs as a standalone document, not an embedded
// approximation (history, URL and focus are part of the actual example contract).
function referencedFrameworkExamples(root, component, framework) {
  if (component.kind !== 'pattern') return [];
  return (component.exampleReferences ?? []).flatMap(reference => {
    const adaptation = reference.frameworks.find(entry =>
      entry.framework === framework.exampleKey && entry.port === reference.evidence.port);
    if (!adaptation) return [];
    return [{
      id: reference.id,
      title: reference.title,
      description: reference.description ?? '',
      documentationSection: null,
      language: adaptation.language ?? 'text',
      sourcePath: adaptation.sourcePath,
      source: readFileSync(path.join(root, adaptation.sourcePath), 'utf8').trim(),
      standalone: true,
      referenceOwner: reference.owner,
    }];
  });
}

function accessibilityEvidence(root, component) {
  const sourcePath = `${component.facets.root}accessibility.json`;
  if (!exists(root, sourcePath)) return { sourcePath: null, value: null };
  return { sourcePath, value: readJson(root, sourcePath) };
}

// Follow actual private shared stylesheet imports in projected Web coordinates.
// The token catalog and unrelated component styles are not measurement evidence.
function measurementStyleSource(root, component, cssPath, fail) {
  const projectedPath = path.posix.join(component.surfaces.web?.projectionPath ?? '', component.unitId + '.css');
  const visited = new Set();
  function collect(sourcePath, projected) {
    if (visited.has(projected)) return '';
    visited.add(projected);
    if (!exists(root, sourcePath)) fail('missing part token source: ' + sourcePath);
    const css = readFileSync(path.join(root, sourcePath), 'utf8');
    const shared = [];
    for (const [, specifier] of css.matchAll(/@import\s+(?:url\(\s*)?['"]([^'"]+)['"]/g)) {
      const target = specifier.startsWith('#styles/')
        ? 'packages/web/src/styles/' + specifier.slice('#styles/'.length)
        : specifier.startsWith('.') ? path.posix.normalize(path.posix.join(path.posix.dirname(projected), specifier)) : '';
      if (!target.startsWith('packages/web/src/styles/internal/') || !target.endsWith('.css')) continue;
      shared.push(collect(target, target));
    }
    return [css, ...shared].join('\n');
  }
  return collect(cssPath, projectedPath);
}

// Optional, portable presentation annotations. These describe semantic parts and
// token candidates, not a public slot API or the result of the browser cascade.
function studioFile(root, owner, filename) {
  const local = owner.facets.studio && path.join(owner.facets.studio, filename);
  const legacy = owner.facets.docs && path.join(owner.facets.docs, filename);
  if (!local) return legacy;
  const hasLocal = exists(root, local);
  if (exists(root, legacy) && (hasLocal || exists(root, path.join(owner.facets.studio, 'react.tsx')))) {
    throw new Error(owner.id + ' must keep Studio metadata at ' + local + '. ' +
      (hasLocal ? 'Remove the duplicate at ' : 'Move the file from ') + legacy);
  }
  return hasLocal ? local : legacy;
}

function measurementMetadata(root, component) {
  const sourcePath = studioFile(root, component, 'measurements.json');
  if (!exists(root, sourcePath)) return null;
  const authored = readJson(root, sourcePath);
  const fail = message => { throw new Error(component.id + ' measurement: ' + message); };
  if (authored.profile !== undefined && !Object.hasOwn(measurementProfiles, authored.profile)) fail('unknown inspection profile');
  if (authored.profile !== undefined && authored.styles !== undefined) fail('choose profile or explicit styles');
  const model = { ...authored, styles: authored.styles ?? measurementProfiles[authored.profile] };
  const hook = value => typeof value === 'string' && /^\[data-vf-[a-z0-9-]+\]$/.test(value);
  if (model.stateSelector !== undefined && !hook(model.stateSelector)) fail('invalid state selector');
  if (model.capture !== undefined && model.capture !== 'modal') fail('invalid capture mode');
  if (model.content !== undefined && !['inline','none'].includes(model.content)) fail('invalid content inspection mode');
  if (model.loadingPseudo !== undefined && model.loadingPseudo !== '::before') fail('unsupported loading pseudo-element');
  const nonempty = value => typeof value === 'string' && value.trim().length > 0;
  if (model.schemaVersion !== 1 || model.unit !== component.id ||
      !/^\[data-vf-[a-z0-9-]+\]$/.test(model.rootSelector) ||
      !Array.isArray(model.parts) || !model.parts.length ||
      !Array.isArray(model.styles) || !model.styles.length) fail('invalid schema or owner');
  const parts = new Set();
  for (const part of model.parts) {
    if (!nonempty(part.id) || parts.has(part.id) || !nonempty(part.label) || !nonempty(part.description)) fail('invalid part');
    if (part.id === 'root' && part.target) fail('root is implicit');
    if (!/^[a-z][a-z0-9-]*$/.test(part.id)) fail('invalid part identity');
    if (part.target && (!hook(part.target.selector) ||
        !['root','preview'].includes(part.target.scope ?? 'root') ||
        (part.target.repeat !== undefined && typeof part.target.repeat !== 'boolean') ||
        (part.target.surface !== undefined && part.target.surface !== 'top-layer'))) fail('invalid inspection target');
    if(part.tokens !== undefined) {
      if(!Array.isArray(part.tokens)||part.tokens.some(token=>typeof token!=='string'||!/^--vf-[a-z0-9-]+$/.test(token))||new Set(part.tokens).size!==part.tokens.length) fail('invalid part tokens');
      const cssPath=path.join(component.facets.root,'web',component.unitId+'.css');
      if(!exists(root,cssPath)) fail('missing part token source');
      const css=measurementStyleSource(root,component,cssPath,fail);
      if(part.tokens.some(token=>!new RegExp('var\\(\\s*'+token+'(?=\\s*[,\\)])').test(css))) fail('part token not referenced by component stylesheet');
    }
    parts.add(part.id);
  }
  if (model.overview !== undefined) {
    const ids=new Set();
    if(!Array.isArray(model.overview)||!model.overview.length||model.overview.length>8) fail('invalid overview');
    for(const note of model.overview) {
      if(!note||!nonempty(note.id)||!nonempty(note.label)||note.label.length>32||ids.has(note.id)||
         !parts.has(note.part)||!['box','content','padding','gap','focus','travel','indicator','pseudo-box','viewport','offset'].includes(note.kind)||
         !['above','below'].includes(note.lane)||
         (note.match!==undefined&&!['selected','checked'].includes(note.match))||
         (note.relatedPart!==undefined&&!parts.has(note.relatedPart))||
         (['travel','offset'].includes(note.kind)&&!note.relatedPart)||
         (note.kind==='pseudo-box' ? !['::before','::after'].includes(note.pseudo) : note.pseudo!==undefined)) fail('invalid overview annotation');
      if(note.part!=='root'&&!model.parts.find(part=>part.id===note.part)?.target) fail('overview requires inspectable part');
      ids.add(note.id);
    }
    for(const lane of ['above','below']) if(model.overview.filter(note=>note.lane===lane).length>4) fail('overview lane too dense');
  }
  const properties = new Set();
  for (const group of model.styles) {
    if (!nonempty(group.group) || !Array.isArray(group.properties) || !group.properties.length) fail('invalid style group');
    for (const entry of group.properties) {
      if (!nonempty(entry.label) || !/^[a-z][a-z-]+$/.test(entry.property) ||
          properties.has(entry.property) || !Array.isArray(entry.tokens) ||
          entry.tokens.some(token => !/^--vf-[a-z0-9-]+$/.test(token))) fail('invalid style property or token');
      properties.add(entry.property);
    }
  }
  // A narrow source-backed rule reference for the schematic. Do not infer
  // computed style or implement a general CSS parser here.
  let focusRule = null;
  if (model.focusRule) {
    const { source, selector } = model.focusRule;
    const familyRule = component.componentFamily && source === 'shared/web/accessibility.css' &&
      /^:where\(\[data-vf-[a-z0-9-]+\]:focus-visible\)$/.test(selector);
    if (!familyRule && (source !== 'web/' + component.unitId + '.css' ||
        selector !== ':where(' + model.rootSelector.slice(0,-1) + ']:focus-visible)')) fail('invalid focus rule reference');
    const cssPath = path.join(familyRule ? component.componentFamily.path : component.facets.root, source);
    if (!exists(root, cssPath)) fail('missing focus rule source');
    const css = readFileSync(path.join(root, cssPath), 'utf8');
    const marker = selector + ' {';
    const first = css.indexOf(marker);
    if (first < 0) fail('missing focus selector');
    const body = css.slice(first + marker.length, css.indexOf('}', first + marker.length));
    const declarations = Object.fromEntries([...body.matchAll(/\b(outline(?:-offset)?)\s*:\s*([^;]+);/g)].map(match => [match[1],match[2].trim()]));
    if (!declarations.outline || !declarations['outline-offset']) fail('missing focus declarations');
    focusRule = { sourcePath:cssPath, selector, declarations };
  }
  return { ...model, title: component.title ?? component.name ?? component.unitId, sourcePath, ...(focusRule ? {focusRule} : {}) };
}

// Optional presentation hints for checked-in examples. Default is deliberately
// restrictive; the renderer owns sandbox policy and sizing, not arbitrary CSS.
function studioMetadata(root, owner) {
  const sourcePath = studioFile(root, owner, 'studio.json');
  const authored = exists(root, sourcePath) ? readJson(root, sourcePath) : { schemaVersion: 1 };
  if (authored.schemaVersion !== 1 || Object.keys(authored).some(key => !['schemaVersion', 'exampleFrame', 'configuration', 'themeContracts'].includes(key))) {
    throw new Error('Invalid Studio metadata: ' + owner.id);
  }
  const familyFile = owner.componentFamily?.path && owner.componentFamily.path + '/studio/fields.json';
  const configuration = authored.configuration && prepareStudioConfiguration(
    authored.configuration, familyFile && exists(root, familyFile)
      ? readFamilyFields(pathToFileURL(path.join(root, familyFile)), owner.id) : {},
  );
  const frame = authored.exampleFrame ?? {};
  if (!frame || typeof frame !== 'object' || Array.isArray(frame) ||
      Object.keys(frame).some(key => !['forms', 'size'].includes(key)) ||
      (frame.forms !== undefined && typeof frame.forms !== 'boolean') ||
      (frame.size !== undefined && !['regular', 'tall'].includes(frame.size))) {
    throw new Error('Invalid Studio example frame: ' + owner.id);
  }
  return { schemaVersion: 1, exampleFrame: { forms: frame.forms ?? false, size: frame.size ?? 'regular' },
    configuration: configuration ? resolveStudioConfiguration(configuration) : null,
    propertyContracts: projectPropertyContractUsage(configuration),
    themeProperties: projectThemePropertyContracts(authored.themeContracts) };
}

function normalizeOwner(root, component, framework, graph) {
  const surface = component.surfaces[framework.surface];
  const apiAvailable = Boolean(surface?.publicEntrypoints.length);
  // Framework-authored examples may consume shared Web CSS directly even
  // when another framework also offers a thin authoring component adapter.
  // Never invent a package API in a framework that has no real public export.
  const cssEntrypoint = `@vyrnforge/web/styles/${component.unitId}.css`;
  const cssRecipeStyle = component.kind === 'component' &&
    component.surfaces.web?.publicEntrypoints.includes(cssEntrypoint)
      ? cssEntrypoint : null;
  const shared = sharedContent(root, component);
  const adaptation = frameworkContent(root, component, surface);
  const examples = [...frameworkExamples(root, component, framework), ...referencedFrameworkExamples(root, component, framework)];
  if (new Set(examples.map(example => example.id)).size !== examples.length) throw new Error('Duplicate documentation example: ' + component.id);
  const studio = studioMetadata(root, component);
  // Preserve the canonical family landing page on surfaces without a runnable example.
  const studioGuide = component.facets.studio && studio.configuration &&
    (framework.id === 'react' || component.componentFamily?.defaultComponent === component.unitId);
  const patternGuide = component.kind === 'pattern' && !Object.keys(component.surfaces).length &&
    component.documentationAvailable && (framework.id === 'native-web' || examples.length > 0 || Boolean(studioGuide));
  const cssOnlyGuide = !apiAvailable && Boolean(cssRecipeStyle && shared.content && examples.length);
  const guideOnly = patternGuide || cssOnlyGuide;
  if (!apiAvailable && !guideOnly) return null;
  const headings = new Set(shared.content?.sections.map((section) => section.heading) ?? []);
  for (const example of examples) {
    if (example.documentationSection && !headings.has(example.documentationSection)) {
      throw new Error(`${component.unitId} example ${example.id} references missing shared documentation section ${example.documentationSection}`);
    }
  }
  const galleryPath = adaptation.sourcePath && path.posix.join(path.posix.dirname(adaptation.sourcePath), 'gallery.json');
  const gallery = exists(root, galleryPath) ? normalizeGalleryPresentation(readJson(root, galleryPath), {
    unit: component.id, framework: framework.id, sharedContent: shared.content,
    frameworkContent: adaptation.content, examples,
  }) : null;
  const accessibility = accessibilityEvidence(root, component);
  const group = component.documentationGroup ?? 'components';

  return {
    id: component.unitId,
    title: component.name,
    group,
    kind: component.kind,
    responsibility: component.responsibility ?? null,
    family: component.family ?? null,
    framework: framework.id,
    frameworkLabel: framework.label,
    surface: framework.surface,
    status: component.status,
    publicEntrypoints: surface?.publicEntrypoints ?? [],
    authoringMode: surface?.authoringMode ?? 'product-unit',
    guideOnly,
    cssRecipeStyle: cssOnlyGuide ? cssRecipeStyle : null,
    exampleReferences: component.exampleReferences ?? [],
    sharedSourcePath: shared.sourcePath,
    sharedContent: shared.content,
    frameworkSourcePath: adaptation.sourcePath,
    frameworkContent: adaptation.content,
    gallery,
    examples,
    accessibilityPath: accessibility.sourcePath,
    accessibility: accessibility.value,
    standardReferences: deriveAccessibilityReferences(accessibility.value),
    measurements: measurementMetadata(root, component),
    studio,
    componentRelations: component.kind === 'component' && apiAvailable ? directComponentReferences(root, graph, component, framework.surface) : [],
    showcaseAvailable: Boolean(shared.content && (guideOnly || examples.length || studioGuide)),
    apiAvailable,
    showcaseRoute: component.kind === 'pattern'
      ? `patterns/${component.unitId}/`
      : `components/${component.unitId}/`,
    apiRoute: apiAvailable ? (component.kind === 'pattern'
      ? `api/patterns/${component.unitId}/`
      : `api/components/${component.unitId}/`) : null,
  };
}

// Conceptual discovery is a projection over existing graph owners, not a runtime dependency.
const taxonomyPath = 'documentation/site/component-taxonomy.json';

function readComponentCategories(componentTaxonomy, components) {
  const groups = Array.isArray(componentTaxonomy.groups) ? componentTaxonomy.groups : [];
  const seen = new Set();
  for (const group of groups) {
    if (!group?.id || !group?.label || seen.has(group.id)) {
      throw new Error('documentation/site/component-taxonomy.json contains an invalid group');
    }
    seen.add(group.id);
  }
  return groups.map(group => ({
    ...group,
    components: components.filter(component => component.documentationCategory === group.id)
      .map(component => component.unitId),
  }));
}

export function consumerComponentGroups(componentCategories, pages) {
  const classified = new Set();
  const groups = componentCategories.map((category) => {
    const members = pages
      .filter((page) => category.components.includes(page.id))
      .sort((left, right) => left.title.localeCompare(right.title));
    for (const member of members) classified.add(member.id);
    return { ...category, members };
  }).filter((group) => group.members.length);

  const unclassified = pages
    .filter((page) => !classified.has(page.id))
    .sort((left, right) => left.title.localeCompare(right.title));
  if (unclassified.length) {
    groups.push({
      id: 'other',
      label: 'Other',
      description: 'Additional public components that have not yet been assigned to a consumer-facing documentation category.',
      components: [],
      members: unclassified,
    });
  }
  return groups;
}

// Compile one inventory of actual documented destinations. The renderer can
// restrict this to its proven routes, without inventing package availability.
export function projectRenderedDocumentationCatalog(model, renderedRoutes) {
  const rendered = new Set(renderedRoutes);
  const guides = model.showcasePages.filter(page => rendered.has(page.route));
  const guideUnits = new Set(guides.map(page => page.kind + ':' + page.id));
  function topic(page) {
    const unit = page.kind + ':' + page.id;
    const api = page.pageKind === 'api';
    return {
      unit, id: page.id, title: page.title, kind: page.kind,
      pageKind: page.pageKind, route: page.route,
      apiOnly: api && !guideUnits.has(unit),
      keywords: [page.id.replaceAll('-', ' '), page.group, ...page.publicEntrypoints,
        ...page.examples.map(example => example.title), api ? 'public API props reference' : 'usage examples playground'].filter(Boolean).join(' '),
    };
  }
  const groups = consumerComponentGroups(model.componentCategories, guides.filter(page => page.kind === 'component'))
    .map(group => ({ id: group.id, label: group.label, items: group.members.map(topic) }));
  const patterns = guides.filter(page => page.kind === 'pattern');
  if (patterns.length) groups.push({ id: 'patterns', label: 'Patterns', items: patterns.map(topic) });
  return {
    groups,
    api: model.apiPages.filter(page => rendered.has(page.route)).map(topic),
  };
}

function compileComponentFamilies(taxonomy, graph, publicCatalog) {
  // Existing cross-owner navigation may also include unmigrated patterns.
  const definitions = structuredClone(taxonomy.families ?? []);
  for (const owner of graph.components) {
    const family = owner.componentFamily;
    if (!family) continue;
    const canonical = 'component:' + family.defaultComponent;
    let group = definitions.find(item => item.canonical === canonical);
    if (!group) {
      group = { id: family.id, label: family.name, canonical, members: [] };
      definitions.push(group);
    }
    if (family.description) group.description = family.description;
    if (!group.members.some(member => member.unit === owner.id)) {
      const member = { unit: owner.id, purpose: owner.familyPurpose ?? owner.name };
      if (member.unit === canonical) group.members.unshift(member);
      else group.members.push(member);
    }
  }
  const known = new Set([...graph.components, ...graph.patterns].map(owner => owner.id));
  const available = new Map(publicCatalog.map(owner => [owner.kind + ':' + owner.id, owner]));
  const familyIds = new Set();
  const assigned = new Set();
  return definitions.flatMap(family => {
    if (!family.id || !family.label || familyIds.has(family.id) || !Array.isArray(family.members) ||
      !family.members.some(member => member.unit === family.canonical)) {
      throw new Error('Invalid documentation family: ' + family.id);
    }
    familyIds.add(family.id);
    const members = family.members.flatMap(member => {
      if (!known.has(member.unit) || assigned.has(member.unit) || !member.purpose) {
        throw new Error('Invalid or duplicate documentation family member: ' + member.unit);
      }
      assigned.add(member.unit);
      const owner = available.get(member.unit);
      const route = owner?.showcaseAvailable ? owner.showcaseRoute : owner?.apiAvailable ? owner.apiRoute : null;
      if (!route) return [];
      return [{ unit: member.unit, title: owner.title, route, pageKind: owner.showcaseAvailable ? 'showcase' : 'api', purpose: member.purpose }];
    });
    if (members.length < 2 || !members.some(member => member.unit === family.canonical)) return [];
    return [{ id: family.id, label: family.label, ...(family.description && { description: family.description }), canonical: family.canonical, members }];
  });
}

// A portable Studio page projection. No executable framework objects cross
// this boundary. API-only members stay in family navigation, not the preview.
function compileStudioPages(publicCatalog, families) {
  const owners = new Map(publicCatalog.map(owner => [owner.kind + ':' + owner.id, owner]));
  function specimen(owner, purpose = null) {
    return {
      unit: owner.kind + ':' + owner.id, title: owner.title, route: owner.showcaseRoute, purpose,
      measurements: owner.measurements, componentRelations: owner.componentRelations,
      exampleFrame: owner.studio.exampleFrame, configuration: owner.studio.configuration,
      propertyContracts: owner.studio.propertyContracts,
      examples: owner.kind === 'pattern' ? owner.examples.map(({ id, title, source, standalone, referenceOwner }) => ({ id, title, source, ...(standalone ? { standalone, referenceOwner } : {}) })) : [],
    };
  }
  return publicCatalog.filter(owner => owner.showcaseAvailable).map(owner => {
    const current = specimen(owner);
    const family = families.find(entry => entry.canonical === current.unit);
    return {
      schemaVersion: 1, route: current.route, current,
      family: family ? { id: family.id, label: family.label, description: family.description, members: family.members
        .filter(member => member.pageKind === 'showcase')
        .map(member => specimen(owners.get(member.unit), member.purpose)) } : null,
    };
  });
}

// Project existing normalized routes, never inventing a guide or API route.
// The renderer may retain specialized body exceptions during migration.
export function projectGenericGuideRoutes(model, units) {
  const admitted = new Set(units);
  if (admitted.size !== units.length) throw new Error('Duplicate generic guide owner');
  const pages = [...model.showcasePages, ...model.apiPages];
  const routes = [];
  for (const unit of admitted) {
    const matches = pages.filter(page => page.kind + ':' + page.id === unit);
    if (!matches.length) throw new Error('Unknown generic guide owner: ' + unit);
    for (const page of matches) {
      const api = page.pageKind === 'api';
      routes.push({ route: page.route, view: page.id + (api ? '-api' : ''),
        guideUnit: unit, title: model.frameworkLabel + ' ' + page.title + (api ? ' API' : ''),
        description: api ? 'Source-backed public API' : page.kind === 'pattern' ? 'Executable composition guidance' : 'Public component usage and live Studio' });
    }
  }
  if (new Set(routes.map(page => page.route)).size !== routes.length) throw new Error('Duplicate generic guide route');
  return routes;
}

export function compileFrameworkDocumentation(frameworkId, root = repoRoot, graph = discoverProductGraph(root)) {
  const framework = documentationFrameworks[frameworkId];
  if (!framework) throw new Error(`Unknown documentation framework: ${frameworkId}`);

  const packageEntry = graph.packages.find((entry) => entry.id === framework.packageId);
  if (!packageEntry?.manifest) {
    throw new Error(`${framework.label} documentation requires package @vyrnforge/${framework.packageId}`);
  }

  const publicCatalog = [...graph.components, ...graph.patterns]
    .map((owner) => normalizeOwner(root, owner, framework, graph))
    .filter(Boolean)
    .sort((left, right) => left.title.localeCompare(right.title));

  const componentCatalog = publicCatalog.filter((owner) => owner.kind === 'component');
  const patternCatalog = publicCatalog.filter((owner) => owner.kind === 'pattern');

  const showcasePages = publicCatalog
    .filter((owner) => owner.showcaseAvailable)
    .map((owner) => ({ ...owner, route: owner.showcaseRoute, pageKind: 'showcase' }));

  const apiPages = publicCatalog.filter((owner) => owner.apiAvailable).map((owner) => ({
    ...owner,
    route: owner.apiRoute,
    pageKind: 'api',
  }));

  const taxonomy = exists(root, taxonomyPath) ? readJson(root, taxonomyPath) : {};
  const componentCategories = readComponentCategories(taxonomy, graph.components);
  const componentFamilies = compileComponentFamilies(taxonomy, graph, publicCatalog);
  const secondaryFamilyUnits = new Set(componentFamilies.flatMap(family => family.members.filter(member => member.unit !== family.canonical).map(member => member.unit)));
  return {
    framework: framework.id,
    frameworkLabel: framework.label,
    frameworkSurface: framework.surface,
    packageId: framework.packageId,
    packageName: packageEntry.name,
    packageManifest: packageEntry.manifest,
    publicCatalog,
    componentFamilies,
    componentCategories,
    studioPages: compileStudioPages(publicCatalog, componentFamilies),
    componentCatalog,
    patternCatalog,
    componentDiscoveryCatalog: componentCatalog.filter(owner => !secondaryFamilyUnits.has(owner.kind + ':' + owner.id)),
    patternDiscoveryCatalog: patternCatalog.filter(owner => !secondaryFamilyUnits.has(owner.kind + ':' + owner.id)),
    showcasePages,
    apiPages,
    componentShowcasePages: showcasePages.filter((page) => page.kind === 'component'),
    patternShowcasePages: showcasePages.filter((page) => page.kind === 'pattern'),
    componentApiPages: apiPages.filter((page) => page.kind === 'component'),
    patternApiPages: apiPages.filter((page) => page.kind === 'pattern'),
    // Compatibility alias while the Native renderer is migrated to the shared model.
    pages: showcasePages,
  };
}
