import { createElement as h, useEffect, useState } from 'react';
import { Text } from '@vyrnforge/react/text';

const number = (key, label, value, min, max) => ({ kind: 'number', key, label, default: value, min, max, step: 1 });
const bool = (key, label, value) => ({ kind: 'boolean', key, label, default: value });
const choice = (key, label, value, options) => ({
  kind: 'choice', key, label, default: value, options: options.map(option => ({ value: option, label: option })),
});

const fields = [
  { ...number('total', 'Total pages', 120, 1, 1000000), maxFor: () => 1000000 },
  { ...number('page', 'Current page', 50, 1, 1000000), maxFor: config => config.total },
  { ...bool('windowed', 'Window page numbers', true), available: config => config.total <= 50, hideWhenUnavailable: true },
  { ...choice('neighbors', 'Neighbors', '2', ['1', '2', '3', '4']), available: config => config.windowed, hideWhenUnavailable: true },
  bool('firstLast', 'First and last links', false),
  choice('boundaries', 'Unavailable controls', 'static', ['static', 'omit']),
  choice('jump', 'Page jump', 'range', ['range', 'direct', 'static']),
  { ...choice('presentation', 'Presentation', 'adaptive', ['adaptive', 'numbered', 'compact']), available: config => config.jump !== 'static', hideWhenUnavailable: true },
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
    hrefFor: page => '../../examples/pagination/basic/?page=' + page + '&total=' + config.total,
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
      { label: 'Destinations', keys: ['total', 'page', 'windowed', 'neighbors'] },
      { label: 'Controls', keys: ['firstLast', 'boundaries', 'jump', 'presentation', 'navigation', 'appearance'] },
    ],
    presets: [
      { label: '120 pages', values: {} },
      { label: 'Start at page 1', values: { page: 1 } },
      { label: '10,000 pages', values: { total: 10000, page: 5000 } },
      { label: 'Last page', values: { page: 120 } },
      { label: 'Compact', values: { presentation: 'compact' } },
      { label: 'Numbered', values: { presentation: 'numbered' } },
      { label: 'Outlined with labels', values: { appearance: 'outlined', navigation: 'both', presentation: 'numbered' } },
      { label: 'Direct jump', values: { jump: 'direct', presentation: 'numbered' } },
      { label: 'Static ellipsis', values: { jump: 'static' } },
      { label: 'First and last', values: { firstLast: true } },
      { label: 'All pages', values: { total: 5, page: 2, windowed: false } },
      { label: 'Omit boundaries', values: { page: 1, boundaries: 'omit', firstLast: true } },
    ],
    Preview: PaginationPreview,
    source: config => source.replace(marker, 'export const paginationDefaults: PaginationOptions = ' + JSON.stringify(config, null, 2) + ';'),
  };
}
