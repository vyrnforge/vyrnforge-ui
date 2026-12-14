import { createElement as h, useEffect, useState } from 'react';
import { Text } from '@vyrnforge/react/text';
import { bindStudioConfiguration } from './playground-config.mjs';
import { resolveStudioConfiguration } from '../../tooling/docs/studio-configuration.mjs';
import paginationStudio from '../../product/components/composite-widgets/content-navigation/pagination/docs/studio.json' with { type: 'json' };

const effectiveTotal = config => config.pageSize === 'off' ? config.total : Math.max(1, Math.ceil(config.itemCount / Number(config.pageSize)));
const paginationConfiguration = bindStudioConfiguration(resolveStudioConfiguration(paginationStudio.configuration), {
  total: { maxFor: () => 1000000, available: config => config.pageSize === 'off', hideWhenUnavailable: true },
  itemCount: { maxFor: () => 10000000, available: config => config.pageSize !== 'off', hideWhenUnavailable: true },
  page: { maxFor: effectiveTotal },
  windowed: { available: config => effectiveTotal(config) <= 50, hideWhenUnavailable: true },
  neighbors: { available: config => config.windowed, hideWhenUnavailable: true },
  presentation: { available: config => config.jump === 'inline', hideWhenUnavailable: true },
});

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
    compactPresets: true,
    reportsValueChanges: true,
    canvas: 'wide',
    ...paginationConfiguration,
    Preview: PaginationPreview,
    source: config => source.replace(marker, 'export const paginationDefaults: PaginationOptions = ' + JSON.stringify(config, null, 2) + ';'),
  };
}
