// A bounded, portable gallery presentation. All prose and executable examples
// remain product-owned Markdown/TSX; this metadata only selects their layout.
const object = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const text = value => typeof value === 'string' && value.trim().length > 0;
const identity = value => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
const allowed = (value, keys) => object(value) && Object.keys(value).every(key => keys.includes(key));
const sectionDefaults = {
  playground: { suffix: 'playground', heading: 'Playground' },
  setup: { suffix: 'setup', heading: 'Get started' },
  examples: { suffix: 'examples', heading: 'Examples' },
  guidance: { suffix: 'guidelines', heading: 'Usage guidelines' },
  reference: { suffix: 'related', heading: 'Related components and API' },
};

export function normalizeGalleryPresentation(authored, context) {
  const { unit, framework, sharedContent, frameworkContent, examples } = context;
  const fail = detail => { throw new Error(unit + ' gallery: ' + detail); };
  if (!allowed(authored, ['schemaVersion','eyebrow','anchorPrefix','legacyGroup','sections','setup','guidance','examples','apiLabel','related']) ||
      authored.schemaVersion !== 1 || !text(authored.eyebrow)) fail('invalid metadata');
  const anchorPrefix = authored.anchorPrefix ?? framework + '-' + unit.split(':')[1];
  if (!identity(anchorPrefix) || (authored.legacyGroup !== undefined && authored.legacyGroup !== 'typography')) fail('invalid anchor or legacy group');
  if (authored.sections !== undefined && !allowed(authored.sections, Object.keys(sectionDefaults))) fail('invalid section overrides');
  const sections = Object.entries(sectionDefaults).map(([role, defaults]) => {
    const override = authored.sections?.[role] ?? {};
    if (!allowed(override, ['suffix','heading']) || (override.suffix !== undefined && !identity(override.suffix)) ||
        (override.heading !== undefined && !text(override.heading))) fail('invalid ' + role + ' section');
    return { role, id: anchorPrefix + '-' + (override.suffix ?? defaults.suffix), heading: override.heading ?? defaults.heading };
  });
  if (new Set(sections.map(section => section.id)).size !== sections.length) fail('duplicate section anchor');
  function validateHeadings(source, headings) {
    const available = new Set((source === 'shared' ? sharedContent : frameworkContent)?.sections.map(section => section.heading) ?? []);
    if (!Array.isArray(headings) || !headings.length || new Set(headings).size !== headings.length || headings.some(heading => !available.has(heading))) {
      fail('unknown or duplicate ' + source + ' heading: ' + JSON.stringify(headings));
    }
  }
  if (!allowed(authored.setup, ['headings','note']) || (authored.setup.note !== undefined && typeof authored.setup.note !== 'boolean')) fail('invalid setup');
  validateHeadings('framework', authored.setup.headings);
  if (!Array.isArray(authored.guidance) || !authored.guidance.length) fail('missing guidance');
  for (const group of authored.guidance) {
    if (!allowed(group, ['source','headings','anchorPrefix']) || !['shared','framework'].includes(group.source) ||
        (group.anchorPrefix !== undefined && !identity(group.anchorPrefix))) fail('invalid guidance group');
    validateHeadings(group.source, group.headings);
  }
  const slugs = new Set(examples.map(example => example.id.slice(unit.split(':')[1].length + 1)));
  const options = authored.examples ?? {};
  const height = value => Number.isFinite(value) && value >= 8 && value <= 60;
  if (!allowed(options, ['lead','eager','minRem','heights','titleSuffix','basicOwnerTitle']) ||
      (options.lead !== undefined && (!Array.isArray(options.lead) || new Set(options.lead).size !== options.lead.length || options.lead.some(slug => !slugs.has(slug)))) ||
      (options.eager !== undefined && !slugs.has(options.eager)) ||
      (options.minRem !== undefined && !height(options.minRem)) ||
      (options.heights !== undefined && (!object(options.heights) || Object.entries(options.heights).some(([slug,value]) => !slugs.has(slug) || !height(value)))) ||
      (options.titleSuffix !== undefined && !text(options.titleSuffix)) ||
      (options.basicOwnerTitle !== undefined && typeof options.basicOwnerTitle !== 'boolean')) fail('invalid example presentation');
  const related = authored.related ?? [];
  if (!Array.isArray(related) || related.some(entry => !allowed(entry,['unit','label']) ||
      typeof entry.unit !== 'string' || !/^(?:(?:component|pattern):[a-z0-9]+(?:-[a-z0-9]+)*|library:icons)$/.test(entry.unit) ||
      (entry.label !== undefined && !text(entry.label))) ||
      new Set(related.map(entry => entry.unit)).size !== related.length ||
      related.some(entry => entry.unit === unit)) fail('invalid related topic');
  if (authored.apiLabel !== undefined && !text(authored.apiLabel)) fail('invalid API label');
  return {
    schemaVersion: 1, eyebrow: authored.eyebrow, anchorPrefix,
    legacyGroup: authored.legacyGroup ?? null, sections, setup: authored.setup,
    guidance: authored.guidance, examples: options, apiLabel: authored.apiLabel ?? null, related,
  };
}
