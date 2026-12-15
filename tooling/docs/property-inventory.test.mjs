import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { discoverProductGraph } from '../product/discover-product-graph.mjs';
import { repoRoot } from '../testing/discover-product-units.mjs';
import { collectPropertyInventory, applyPropertyReviewEvidence } from './property-inventory.mjs';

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

it('reports source-review coverage separately from binding and owner conformance', () => {
  const inventory = collectPropertyInventory(repoRoot);
  const fields = inventory.owners.flatMap(owner => owner.studio.resolvedFields);
  expect(inventory.summary.studioFields).toBe(fields.length);
  expect(inventory.summary.sourceReviewedFields + inventory.summary.sourceUnreviewedFields).toBe(fields.length);
  expect(inventory.summary.bindingReviewedFields).toBe(0);
  expect(inventory.summary.bindingUnreviewedFields).toBe(fields.length);
  expect(inventory.summary.semanticUnreviewedOwners).toBe(inventory.owners.length);
  expect(inventory.reviewFindings.some(finding => finding.owner === 'component:search-field' && finding.fieldPath === null && finding.disposition === 'inapplicable')).toBe(true);
  const rating = inventory.owners.find(owner => owner.id === 'component:rating');
  expect(rating.studio.resolvedFields.find(field => field.key === 'max')).toMatchObject({min:1,max:10,step:1});
});
it('preserves stale observations without counting them as current source evidence', () => {
  const records = JSON.parse(readFileSync(path.join(repoRoot, 'tooling/docs/property-review-evidence.json'), 'utf8'));
  const original = records.find(record => record.owner === 'component:input');
  const makeInventory = () => ({owners:[{id:original.owner,semanticReview:'unreviewed',surfaces:[],studio:{resolvedFields:[{key:'fieldSize',parent:[],sourceReview:'unreviewed',bindingReview:'unreviewed'}]}}]});
  // Use an actual current blob for this isolated fixture, not a fragile assumption
  // that the historical review remains current after later source edits.
  const file = Object.keys(original.sources)[0];
  const bytes = readFileSync(path.join(repoRoot, file));
  const blob = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
  const fresh = {...original,sources:{[file]:blob}};
  const base = makeInventory();
  const reviewed = applyPropertyReviewEvidence(base, [fresh], repoRoot);
  expect(reviewed.reviewFindings[0].status).toBe('current');
  expect(reviewed.summary.sourceReviewedFields).toBe(1);
  expect(reviewed.summary.bindingReviewedFields).toBe(0);
  expect(base.owners[0].studio.resolvedFields[0].sourceReview).toBe('unreviewed');
  const stale = {...original,sources:{[file]:'0'.repeat(40)}};
  expect(applyPropertyReviewEvidence(reviewed,[stale],repoRoot).summary.sourceReviewedFields).toBe(0);
  const result = applyPropertyReviewEvidence(makeInventory(), [stale], repoRoot);
  expect(result.reviewFindings[0].status).toBe('stale');
  expect(result.summary.sourceReviewedFields).toBe(0);
  expect(result.summary.staleFindings).toBe(1);
  expect(() => applyPropertyReviewEvidence(makeInventory(), [stale,stale], repoRoot)).toThrow('Duplicate property review evidence');
  const missing = applyPropertyReviewEvidence({owners:[]}, [original], repoRoot);
  expect(missing.reviewFindings[0].status).toBe('stale');
  expect(missing.summary.sourceReviewedFields).toBe(0);
});
