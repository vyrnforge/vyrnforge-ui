import { createElement as h, useEffect, useState } from 'react';
import { Text } from '@vyrnforge/react/text';

const number = (key, label, value, min, max) => ({ kind: 'number', key, label, default: value, min, max, step: 1 });
const bool = (key, label, value) => ({ kind: 'boolean', key, label, default: value });
const choice = (key, label, value, options) => ({
  kind: 'choice', key, label, default: value, options: options.map(option => ({ value: option, label: option })),
});

const effectiveTotal = config => config.pageSize === 'off' ? config.total : Math.max(1, Math.ceil(config.itemCount / Number(config.pageSize)));
const fields = [
  { ...number('total', 'Total pages', 120, 1, 1000000), maxFor: () => 1000000, available: config => config.pageSize === 'off', hideWhenUnavailable: true },
  choice('pageSize', 'Items per page', 'off', ['off', '10', '25', '50', '100']),
  { ...number('itemCount', 'Total items', 3000, 0, 10000000), maxFor: () => 10000000, available: config => config.pageSize !== 'off', hideWhenUnavailable: true },
  { ...number('page', 'Current page', 50, 1, 1000000), maxFor: effectiveTotal },
  { ...bool('windowed', 'Window page numbers', true), available: config => effectiveTotal(config) <= 50, hideWhenUnavailable: true },
  { ...choice('neighbors', 'Neighbors', '1', ['1', '2', '3', '4']), available: config => config.windowed, hideWhenUnavailable: true },
  bool('firstLast', 'First and last links', false),
  choice('boundaries', 'Unavailable controls', 'static', ['static', 'omit']),
  choice('jump', 'Ellipsis behavior', 'inline', ['inline', 'static']),
  { ...choice('presentation', 'Presentation', 'adaptive', ['adaptive', 'numbered', 'compact']), available: config => config.jump === 'inline', hideWhenUnavailable: true },
  choice('navigation', 'Navigation labels', 'icons', ['icons', 'text', 'both']),
  choice('appearance', 'Appearance', 'minimal', ['minimal', 'outlined']),
];
function PaginationPreview({ config, update, report }) {
  const [Demo, setDemo] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    import('../../product/components/composite-widgets/content-navigation/pagination/examples/basic/pagination-demo.tsx').then(module => {
      if (active) setDemo(() => module.PaginationDemo);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);
  return Demo ? h(Demo, {
    options: config,
    onPageChange: page => { report?.('Page requested', { page }); update('page', page); },
    onPageSizeChange: size => { update('page', 1); update('pageSize', size); report?.('Page size changed', { size: Number(size) }); },
    hrefFor: page => '../../examples/pagination/basic/?page=' + page + (config.pageSize === 'off' ? '&total=' + config.total : '&items=' + config.itemCount + '&size=' + config.pageSize),
  }) : h(Text, { role: failed ? 'alert' : 'status' }, failed ? 'Unable to load the Pagination preview. Open the full example below.' : 'Loading Pagination preview…');
}

export function makePaginationPlayground(source) {
  const marker = /export const paginationDefaults: PaginationOptions = \{[\s\S]*?\n\};/;
  if (!marker.test(source)) throw new Error('Pagination example defaults missing');
  return {
    studio: true,
    canvas: 'wide',
    fields,
    sections: [
      { label: 'Pages', keys: ['pageSize', 'total', 'itemCount', 'page', 'presentation', 'jump'] },
      { label: 'Advanced', keys: ['windowed', 'neighbors', 'firstLast', 'boundaries', 'navigation', 'appearance'] },
    ],
    presets: [
      { label: '120 pages', values: {} },
      { label: 'Start at page 1', values: { page: 1 } },
      { label: '10,000 pages', values: { total: 10000, page: 5000 } },
      { label: 'Compact', values: { presentation: 'compact' } },
      { label: 'Items per page', values: { pageSize: '25', itemCount: 3000, page: 1 } },
    ],
    Preview: PaginationPreview,
    source: config => source.replace(marker, 'export const paginationDefaults: PaginationOptions = ' + JSON.stringify(config, null, 2) + ';'),
  };
}
