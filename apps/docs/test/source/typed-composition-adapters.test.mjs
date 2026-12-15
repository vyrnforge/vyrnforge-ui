import { existsSync, readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { defaultsFor, changeConfiguration } from '../../playground-config.mjs';
import { makeAppShellPlayground } from '../../src/react/features/developer-studio/recipes/AppShellPlayground.tsx';
import { makePaginationPlayground } from '../../src/react/features/developer-studio/recipes/PaginationPlayground.tsx';

const source = path => readFileSync(new URL('../../../../product/' + path, import.meta.url), 'utf8');

describe('typed composition Studio adapters', () => {
  it('retires both root React presentation modules and preserves AppShell defaults and source', () => {
    expect(existsSync(new URL('../../react-app-shell-playground.mjs', import.meta.url))).toBe(false);
    expect(existsSync(new URL('../../react-pagination-playground.mjs', import.meta.url))).toBe(false);
    const example = source('components/application-structures/app-shell/examples/adaptive-workspace/workspace.tsx');
    const adapter = makeAppShellPlayground({ source: example, styleSource: 'companion' });
    const config = changeConfiguration(adapter.fields, defaultsFor(adapter.fields), { headerLabel: 'Updated workspace' });
    expect(adapter.source(config)).toContain('"headerLabel": "Updated workspace"');
    expect(adapter.companionSource).toBe('companion');
    expect(() => makeAppShellPlayground({ source: '' })).toThrow('defaults missing');
  });

  it('preserves Pagination source and dependent page limits', () => {
    const example = source('components/composite-widgets/content-navigation/pagination/examples/basic/pagination-demo.tsx');
    const adapter = makePaginationPlayground(example);
    const config = changeConfiguration(adapter.fields, defaultsFor(adapter.fields), { total: 12, page: 90 });
    expect(config.page).toBe(12);
    expect(adapter.source(config)).toContain('"page": 12');
    expect(() => makePaginationPlayground('')).toThrow('defaults missing');
  });
});

it('keeps numbered window controls applicable only to actual numbered layouts', () => {
  const example = source('components/composite-widgets/content-navigation/pagination/examples/basic/pagination-demo.tsx');
  const adapter = makePaginationPlayground(example);
  const initial = changeConfiguration(adapter.fields, defaultsFor(adapter.fields), {total:12,page:5,neighbors:'3'});
  const available = (key, config) => adapter.fields.find(field=>field.key===key).available(config);
  expect(available('windowed',initial)).toBe(true);
  expect(available('neighbors',initial)).toBe(true);
  const compact = changeConfiguration(adapter.fields,initial,{presentation:'compact'});
  expect(available('windowed',compact)).toBe(false);
  expect(available('neighbors',compact)).toBe(false);
  expect(compact.neighbors).toBe('1');
  expect(compact.page).toBe(5);
  const numbered = changeConfiguration(adapter.fields,compact,{jump:'static'});
  expect(available('presentation',numbered)).toBe(false);
  expect(available('windowed',numbered)).toBe(true);
  expect(available('neighbors',numbered)).toBe(true);
  const unwindowed = changeConfiguration(adapter.fields,numbered,{windowed:false});
  expect(available('neighbors',unwindowed)).toBe(false);
  const large = changeConfiguration(adapter.fields,unwindowed,{total:10000});
  expect(large.windowed).toBe(true);
  expect(available('windowed',large)).toBe(false);
  expect(available('neighbors',large)).toBe(true);
});
