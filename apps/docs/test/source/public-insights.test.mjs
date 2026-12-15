import { test, expect } from 'vitest';
import { projectPublicInsights, renderPublicInsights } from '../../public-insights.mjs';

test('public projection emits only declarations, not raw graph or private evidence', () => {
  const graph = { root: '/private/secret', evidence: 'do-not-export',
    components: [
      { unitId: 'a', name: 'A <test>', surfaces: { web: { publicEntrypoints: ['style'], private: 'do-not-export' }, react: { publicEntrypoints: ['entry'] } } },
      { unitId: 'draft', name: 'Draft', surfaces: { web: { publicEntrypoints: [] } } },
    ],
    packages: [{ name: '@vyrnforge/test', version: '0.0.0', manifest: { exports: { '.': './a.js' }, private: true, secret: 'do-not-export' } }],
  };
  const result = projectPublicInsights(graph);
  expect(result.components).toEqual([{ id: 'a', title: 'A <test>', surfaces: ['web','react'] }]);
  expect(result.surfaces.map(x=>x.components)).toEqual([1,1,0,0,0]);
  expect(result.packages[0].exportKeys).toBe(1);
  expect(JSON.stringify(result)).not.toContain('do-not-export');
  const html = renderPublicInsights(result);
  expect(html).toContain('A &lt;test&gt;');
  expect(html).not.toContain('/private/secret');
  expect(html).toContain('Not available publicly yet');
  expect(html).toContain('not verified framework support');
});

test('library explorer does not imply measured support from a declaration',()=>{
  const data={components:[{id:'a',title:'A',surfaces:['react']}],surfaces:[{id:'react',label:'React',components:1},{id:'vue',label:'Vue',components:0}],packages:[]};
  const html=renderPublicInsights(data);
  expect(html).toContain('data-explorer-surface="react"><span>Not measured');
  expect(html).toContain('data-explorer-surface="vue">Not declared');
  expect(html).not.toContain('Open component Insights');
});
