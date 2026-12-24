import { existsSync } from 'node:fs';
import { discover, inside, json } from '../../../tooling/repository.mjs';
import { entries, projectionPath } from '../../../tooling/product.mjs';
import { graph } from '../../../tooling/graph.mjs';

export function documentationIdentity(unit, metadata) {
  return metadata.documentation?.showAs === 'component'
    ? { id: 'component:' + unit.unitId, kind: 'component' }
    : { id: unit.id, kind: unit.kind };
}

export function discoverProductGraph(root) {
  const repository = discover(root);
  const publicEntries = entries(repository);
  const units = repository.units.map(unit => {
    const metadataPath = unit.path + '/docs/metadata.json';
    const metadata = existsSync(inside(repository.root, metadataPath)) ? json(repository.root, metadataPath) : {};
    const facet = name => {
      const relative = unit.path + '/' + name;
      return existsSync(inside(repository.root, relative)) ? relative + '/' : null;
    };
    const members = unit.path.split('/').slice(2, -1);
    const surfaces = Object.fromEntries(unit.surfaces.filter(surface => surface.published).map(surface => {
      const pkg = repository.packages.find(pkg => pkg.id === surface.package);
      return [surface.package, {
        authoringMode: 'product-unit',
        authoringPaths: [surface.path + '/'],
        projectionPath: pkg.path + '/' + projectionPath(pkg, unit),
        publicEntrypoints: publicEntries.filter(entry => entry.unit === unit.id && entry.package === pkg.id).map(entry => entry.specifier),
      }];
    }));
    return {
      ...unit,
      ownerId: unit.id,
      ...documentationIdentity(unit, metadata),
      name: unit.manifest.title ?? unit.unitId.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' '),
      status: Object.keys(surfaces).length ? 'implemented' : 'documented',
      documentationGroup: metadata.documentation?.group,
      documentationCategory: metadata.documentation?.category,
      documentationAvailable: Boolean(unit.docs),
      responsibility: members[0],
      family: unit.family?.id ?? members[1],
      componentFamily: unit.family,
      familyPurpose: metadata.documentation?.purpose,
      facets: { root: unit.path + '/', docs: facet('docs'), studio: facet('studio'), shared: facet('shared') },
      surfaces,
      exampleReferences: metadata.exampleReferences ?? [],
    };
  });
  for (const unit of units) {
    unit.exampleReferences = unit.exampleReferences.map(reference => {
      const owner = units.find(candidate => candidate.id === reference.owner);
      const example = owner?.examples.find(candidate => owner.unitId + '/' + candidate.id === reference.id);
      if (!example) throw new Error('Unknown referenced example: ' + reference.id);
      return {
        ...reference, title: example.title,
        frameworks: example.adaptations.filter(adaptation => adaptation.published).map(adaptation => ({
          framework: adaptation.port === 'web' ? 'native-web' : adaptation.port,
          port: adaptation.port, sourcePath: adaptation.source, language: adaptation.language,
        })),
        description: example.description,
      };
    });
  }
  return {
    units,
    components: units.filter(unit => unit.kind === 'component'),
    patterns: units.filter(unit => unit.kind === 'pattern'),
    packages: repository.packages.map(pkg => ({ ...pkg, version: pkg.manifest.version })),
    relationships: graph(repository).edges,
  };
}

export function directComponentReferences(root, model, owner, port) {
  const targets = new Map();
  for (const edge of model.relationships) {
    if (edge.from !== owner.ownerId || edge.fromPort !== port) continue;
    const target = model.units.find(unit => unit.ownerId === edge.to);
    if (target?.kind !== 'component' && target?.kind !== 'pattern') continue;
    const entry = targets.get(target.id) ?? { target: target.id, label: target.name, ports: [] };
    if (!entry.ports.includes(edge.toPort)) entry.ports.push(edge.toPort);
    targets.set(target.id, entry);
  }
  return [...targets.values()].sort((left, right) => left.target.localeCompare(right.target));
}
