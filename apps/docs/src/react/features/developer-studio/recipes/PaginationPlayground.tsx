import { useEffect, useState, type ComponentProps } from 'react';
import { Text } from '@vyrnforge/react/text';
import { PendingPreview } from '../../../shared/preview/LoadingPlaceholder.tsx';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import type { Configuration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import paginationStudio from '../../../../../../../product/components/composite-widgets/content-navigation/pagination/docs/studio.json' with { type: 'json' };
import type { PaginationDemo, PaginationOptions } from '../../../../../../../product/components/composite-widgets/content-navigation/pagination/examples/basic/pagination-demo.tsx';
import type { StudioAdapter } from '../model.ts';

type PreviewProps = ComponentProps<StudioAdapter['Preview']>;
type DemoComponent = typeof PaginationDemo;

const effectiveTotal = (config: Configuration) => config.pageSize === 'off' ? Number(config.total) : Math.max(1, Math.ceil(Number(config.itemCount) / Number(config.pageSize)));
// Static ellipses force numbered layout; adaptive can show numbered links at wider sizes.
const numberedControlsApplicable = (config: Configuration) => config.jump === 'static' || config.presentation !== 'compact';
const paginationConfiguration = bindStudioConfiguration(resolveStudioConfiguration(paginationStudio.configuration), {
  total: { maxFor: () => 1000000, available: (config: Configuration) => config.pageSize === 'off', hideWhenUnavailable: true },
  itemCount: { maxFor: () => 10000000, available: (config: Configuration) => config.pageSize !== 'off', hideWhenUnavailable: true },
  page: { maxFor: effectiveTotal },
  windowed: { available: (config: Configuration) => numberedControlsApplicable(config) && effectiveTotal(config) <= 50, hideWhenUnavailable: true },
  neighbors: { available: (config: Configuration) => numberedControlsApplicable(config) && config.windowed === true, hideWhenUnavailable: true },
  presentation: { available: (config: Configuration) => config.jump === 'inline', hideWhenUnavailable: true },
});

function PaginationPreview({ config, update, report }: PreviewProps) {
  const [Demo, setDemo] = useState<DemoComponent | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    import('../../../../../../../product/components/composite-widgets/content-navigation/pagination/examples/basic/pagination-demo.tsx').then(module => {
      if (active) setDemo(() => module.PaginationDemo);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);
  // The existing Studio normalizer validates the authored fields before rendering.
  const options = config as Configuration & PaginationOptions;
  return Demo ? <Demo options={options}
    onPageChange={page => { report?.('Page requested', { page }); update('page', page); }}
    onPageSizeChange={size => { update('page', 1); update('pageSize', size); report?.('Page size changed', { size: Number(size) }); }}
    hrefFor={page => '../../examples/pagination/basic/?page=' + page + (options.pageSize === 'off' ? '&total=' + options.total : '&items=' + options.itemCount + '&size=' + options.pageSize)}
  /> : failed ? <Text role="alert">Unable to load the Pagination preview. Open the full example below.</Text> :
    <PendingPreview layout="pagination" message="Loading Pagination preview…" />;
}

export function makePaginationPlayground(source: string) {
  const marker = /export const paginationDefaults: PaginationOptions = \{[\s\S]*?\n\};/;
  if (!marker.test(source)) throw new Error('Pagination example defaults missing');
  return {
    studio: true, compactPresets: true, reportsValueChanges: true, canvas: 'wide',
    ...paginationConfiguration,
    Preview: PaginationPreview,
    source: (config: Configuration) => source.replace(marker, 'export const paginationDefaults: PaginationOptions = ' + JSON.stringify(config, null, 2) + ';'),
  } satisfies StudioAdapter;
}
