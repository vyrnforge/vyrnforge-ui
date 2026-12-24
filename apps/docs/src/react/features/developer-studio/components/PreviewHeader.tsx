import type { ReactNode } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { StatusIndicator } from '@vyrnforge/react/status-indicator';
import { Text } from '@vyrnforge/react/text';

/** The same preview heading owns the title and environment tools regardless of
 * measurement availability. Inspection adds actions, not a parallel header. */
export function PreviewHeader({ title, tools, actions, live = true, inspecting = false }: {
  title: string; tools?: ReactNode; actions?: ReactNode; live?: boolean; inspecting?: boolean;
}) {
  return <Flow gap="sm" className="vf-docs-measurement-heading" data-vf-docs-preview-header="">
    <Flow direction="inline" wrap="wrap" align="center" justify="space-between" gap="sm">
      <Flow gap="xs">
        <Text as="h3" variant={inspecting ? 'heading-md' : 'label-md'}>
          {live ? <StatusIndicator severity="success">{title}</StatusIndicator> : title}
        </Text>
        {inspecting && <Text variant="body-sm" tone="secondary">Actual size, spacing and computed styles</Text>}
      </Flow>
      <Flow direction="inline" wrap="wrap" align="center" gap="xs">{actions}</Flow>
    </Flow>
    {tools}
  </Flow>;
}
