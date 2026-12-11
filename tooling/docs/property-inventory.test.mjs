import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { discoverProductGraph } from '../product/discover-product-graph.mjs';
import { repoRoot } from '../testing/discover-product-units.mjs';
import { collectPropertyInventory } from './property-inventory.mjs';

describe('property inventory evidence', () => {
  const graph = discoverProductGraph();
  const inventory = collectPropertyInventory(repoRoot, graph);
  it('covers every current graph unit and every declared surface without claiming semantic completeness', () => {
    expect(inventory.owners.map(owner => owner.id)).toEqual(graph.units.map(owner => owner.id));
    for (const owner of inventory.owners) {
      const node = graph.units.find(unit => unit.id === owner.id);
      expect(owner.surfaces.map(surface => surface.target)).toEqual(Object.values(node.surfaces ?? {}).map(surface => surface.target));
      expect(owner.semanticReview).toBe('unreviewed');
      expect(owner.ownedFiles.every(file => existsSync(path.join(repoRoot, file)))).toBe(true);
      for (const surface of owner.surfaces) expect(surface.review).toBe('unreviewed');
    }
  });
  it('retains real declarations, inherited native contracts, CSS references and reviewed Studio roles separately', () => {
    const button = inventory.owners.find(owner => owner.id === 'component:button');
    expect(button.studio.shared.some(field => field.contract.id === 'geometry.control-size')).toBe(true);
    expect(button.studio.theme.tokens.some(token => token.name === '--vf-control-radius')).toBe(true);
    expect(button.css.some(file => file.tokenReferences.includes('--vf-control-radius'))).toBe(true);
    const react = button.surfaces.find(surface => surface.target === 'react');
    const report = react.reports.find(entry => entry.entrypoint === '@vyrnforge/react/button');
    expect(report.reportPath).toBe('packages/react/etc/react.subpath.button.api.md');
    expect(report.declarations.some(row => row.owner === 'ButtonProps' && row.name === 'extends' && row.type.includes('ButtonHTMLAttributes'))).toBe(true);
    expect(report.declarations.some(row => row.owner === 'ButtonProps' && row.name === 'size')).toBe(true);
    expect(report.review).toBe('unreviewed');
  });
  it('retains FAB presentation evidence under Button without conflating geometry or inventing an owner', () => {
    const button = inventory.owners.find(owner => owner.id === 'component:button');
    const fab = button.studio.themePresentations.fab;
    expect(fab.roles.some(role => role.id === 'geometry.fab')).toBe(true);
    expect(fab.tokens.some(token => token.name === '--vf-fab-height-md')).toBe(true);
    expect(fab.tokens.some(token => token.name === '--vf-control-height-md')).toBe(false);
    expect(button.studio.theme.tokens.some(token => token.name === '--vf-fab-height-md')).toBe(false);
    expect(inventory.owners.some(owner => owner.id === 'component:fab')).toBe(false);
    const sideNav = inventory.owners.find(owner => owner.id === 'component:side-nav');
    expect(sideNav.studio.themePresentations).toEqual({});
    expect(sideNav.studio.theme.tokens.some(token => token.name === '--vf-navigation-item-height')).toBe(true);
    expect(button.semanticReview).toBe('unreviewed');
  });
  it('does not silently drop owners without Studio metadata or runtime public surfaces', () => {
    expect(inventory.owners.some(owner => owner.kind === 'capability' && owner.studio.path === null)).toBe(true);
    expect(inventory.owners.some(owner => owner.studio.path === null && owner.semanticReview === 'unreviewed')).toBe(true);
  });
});
