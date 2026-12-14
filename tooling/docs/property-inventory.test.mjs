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
  it('does not silently drop owners without Studio metadata or runtime public surfaces', () => {
    expect(inventory.owners.some(owner => owner.kind === 'capability' && owner.studio.path === null)).toBe(true);
    expect(inventory.owners.some(owner => owner.studio.path === null && owner.semanticReview === 'unreviewed')).toBe(true);
  });
});

it('retains actual discriminated Chip branch evidence and typed Angular and Vue exports without inferring support', () => {
  const current = collectPropertyInventory(repoRoot);
  const chip = inventoryOwner('component:chip');
  const react = chip.surfaces.find(surface => surface.target === 'react').reports[0];
  expect(react.declarations.some(row => row.owner === 'ChipProps' && row.name === 'size' && row.branch)).toBe(true);
  expect(new Set(react.declarations.filter(row => row.owner === 'ChipProps' && row.name === 'href').map(row => row.branch)).size).toBe(3);
  const button = inventoryOwner('component:button');
  const angular = button.surfaces.find(surface => surface.target === 'angular').reports[0];
  expect(angular.declarations.some(row => row.name === 'size' && row.type.includes('InputSignal'))).toBe(true);
  const vue = button.surfaces.find(surface => surface.target === 'vue').reports[0];
  expect(vue.declarations.some(row => row.owner === 'Button' && row.requirement === 'Declared export')).toBe(true);
  function inventoryOwner(id) { return current.owners.find(owner => owner.id === id); }
});

it('projects exact resolved Playground property fields, root and member provenance, and unreviewed binding gaps', () => {
  const current = collectPropertyInventory(repoRoot);
  const owner = id => current.owners.find(entry => entry.id === id);
  const field = (id, key, parent = []) => owner(id).studio.resolvedFields.find(row=>row.key===key&&JSON.stringify(row.parent)===JSON.stringify(parent));
  const button = field('component:button','size');
  const select = field('component:select','fieldSize');
  expect(button).toMatchObject({reference:{kind:'contract',id:'geometry.control-size'},default:'inherit',visual:'control-size',bindingReview:'unreviewed'});
  expect(select).toMatchObject({reference:{kind:'contract',id:'geometry.editor-size'},default:'inherit',visual:'control-size',bindingReview:'unreviewed'});
  expect(button.options).toEqual(select.options);
  const member=field('component:toggle-group','selected',['items']);
  expect(member).toMatchObject({previewOwned:true,kind:'boolean',bindingReview:'unreviewed'});
  expect(field('component:toggle-group','size').parent).toEqual([]);
  expect(current.owners.find(entry=>entry.kind==='capability').studio.resolvedFields).toEqual([]);
  expect(current.owners.flatMap(entry=>entry.studio.resolvedFields).every(row=>row.bindingReview==='unreviewed')).toBe(true);
});
