import { describe, expect, it } from 'vitest';
import {
  allowedInternalDependencies,
  browserPortNames,
  frameworkPortNames,
  publicPackageNames,
  publicPackagePaths,
  sharedImplementationPackageNames,
  ssrPortNames,
} from '../package-model.mjs';
import { assertInternalPackageDependencies } from './package-dependencies.mjs';

describe('public package model', () => {
  it('keeps package names unique and derives the expected workspace paths', () => {
    expect(new Set(publicPackageNames).size).toBe(publicPackageNames.length);
    expect(publicPackagePaths).toEqual(publicPackageNames.map((name) => `packages/${name}`));
  });

  it('derives framework, browser, SSR, and shared implementation roles from the package model', () => {
    expect(frameworkPortNames).toEqual(['react', 'angular', 'vue', 'elements']);
    expect(browserPortNames).toEqual(['web', 'react', 'angular', 'vue', 'elements']);
    expect(ssrPortNames).toEqual(['react', 'angular', 'vue']);
    expect(sharedImplementationPackageNames).toEqual(['core', 'web']);
    expect(frameworkPortNames.every((name) => publicPackageNames.includes(name))).toBe(true);
    expect(browserPortNames.every((name) => publicPackageNames.includes(name))).toBe(true);
  });

  it('encodes the approved internal dependency graph', () => {
    expect(allowedInternalDependencies.core).toEqual([]);
    expect(allowedInternalDependencies.web).toEqual(['@vyrnforge/core']);
    expect(allowedInternalDependencies.icons).toEqual(['@vyrnforge/web']);

    for (const port of frameworkPortNames) {
      expect(allowedInternalDependencies[port]).toEqual(['@vyrnforge/core', '@vyrnforge/web']);
    }
  });

  it('only points dependency edges at declared public packages', () => {
    expect(Object.keys(allowedInternalDependencies).sort()).toEqual([...publicPackageNames].sort());

    for (const dependencies of Object.values(allowedInternalDependencies)) {
      for (const dependency of dependencies) {
        expect(dependency.startsWith('@vyrnforge/')).toBe(true);
        expect(publicPackageNames).toContain(dependency.slice('@vyrnforge/'.length));
      }
    }
  });
});

describe('internal package dependency contract', () => {
  const manifestFor = (name, fields = {}) => ({
    name: `@vyrnforge/${name}`,
    dependencies: Object.fromEntries(allowedInternalDependencies[name].map((dependency) => [dependency, 'workspace:*'])),
    ...fields,
  });

  it('accepts each approved graph and leaves external peers and helpers alone', () => {
    for (const name of publicPackageNames) {
      const manifest = manifestFor(name, {
        peerDependencies: { 'external-framework': '^1.0.0' },
        optionalDependencies: { 'external-optional': '^1.0.0' },
        devDependencies: { 'external-test-tool': '^1.0.0' },
      });
      expect([...assertInternalPackageDependencies(name, manifest)]).toEqual([...allowedInternalDependencies[name]].sort());
    }
  });

  it('rejects missing required edges and forbidden edges in every dependency field', () => {
    expect(() => assertInternalPackageDependencies('react', manifestFor('react', { dependencies: {} }))).toThrow(/internal dependencies must be/);
    for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies', 'devDependencies']) {
      const manifest = manifestFor('react');
      manifest[field] = { ...manifest[field], '@vyrnforge/vue': 'workspace:*' };
      expect(() => assertInternalPackageDependencies('react', manifest)).toThrow(/internal/);
    }
  });

  it('rejects duplicate runtime edges in alternative fields and does not authorize dev-only edges', () => {
    for (const field of ['peerDependencies', 'optionalDependencies']) {
      expect(() => assertInternalPackageDependencies('react', manifestFor('react', {
        [field]: { '@vyrnforge/core': 'workspace:*' },
      }))).toThrow(new RegExp(field));
    }
    const manifest = manifestFor('react', { devDependencies: { '@vyrnforge/core': 'workspace:*' } });
    expect([...assertInternalPackageDependencies('react', manifest)]).toEqual(['@vyrnforge/core', '@vyrnforge/web']);
    expect(() => assertInternalPackageDependencies('react', { ...manifest, dependencies: { '@vyrnforge/web': 'workspace:*' } })).toThrow(/internal dependencies must be/);
  });
});
