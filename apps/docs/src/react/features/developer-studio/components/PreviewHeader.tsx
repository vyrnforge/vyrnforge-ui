import type { ReactNode } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';

/** The same preview heading owns the title and environment tools regardless of
 * measurement availability. Inspection adds actions, not a parallel header. */
export function PreviewHeader({ title, tools, actions, live = true, inspecting = false }: {
  title: string; tools?: ReactNode; actions?: ReactNode; live?: boolean; inspecting?: boolean;
}) {
  return <Flow direction="inline" wrap="wrap" align="start" justify="space-between" gap="sm" className="vf-docs-measurement-heading" data-vf-docs-preview-header="">
    <Flow gap="xs" className="vf-docs-measurement-heading-copy">
      {inspecting && <Text variant="body-sm" tone="secondary">Live component preview</Text>}
      <Text as="h3" variant={inspecting ? 'heading-md' : 'heading-sm'}>{live ? <span className="vf-docs-studio-live">{title}</span> : title}</Text>
      {inspecting && <Text variant="body-sm" tone="secondary">Actual size, spacing and computed styles</Text>}
    </Flow>
    {tools}{actions}
  </Flow>;
}
