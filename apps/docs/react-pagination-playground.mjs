import { createElement as h, useEffect, useState } from 'react';
import { Text } from '@vyrnforge/react/text';
import { defaultsFor } from './playground-config.mjs';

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
  bool('jump', 'Show page jump', true),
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
  const declared = source.match(marker);
  if (!declared) throw new Error('Pagination example defaults missing');
  const defaults = JSON.parse(declared[0].replace('export const paginationDefaults: PaginationOptions = ', '').slice(0, -1));
  if (JSON.stringify(defaults) !== JSON.stringify(defaultsFor(fields))) throw new Error('Pagination Studio defaults differ from example');
  return {
    studio: true,
    canvas: 'wide',
    fields,
    sections: [
      { label: 'Destinations', keys: ['total', 'page', 'windowed', 'neighbors'] },
      { label: 'Controls', keys: ['firstLast', 'boundaries', 'jump'] },
    ],
    presets: [
      { label: '120 pages', values: {} },
      { label: 'Start at page 1', values: { page: 1 } },
      { label: '10,000 pages', values: { total: 10000, page: 5000 } },
      { label: 'Last page', values: { page: 120 } },
      { label: 'First and last', values: { firstLast: true } },
      { label: 'All pages', values: { total: 5, page: 2, windowed: false } },
      { label: 'Omit boundaries', values: { page: 1, boundaries: 'omit', firstLast: true } },
    ],
    Preview: PaginationPreview,
    source: config => source.replace(marker, 'export const paginationDefaults: PaginationOptions = ' + JSON.stringify(config, null, 2) + ';'),
  };
}
