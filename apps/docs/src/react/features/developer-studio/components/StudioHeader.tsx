import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Icon } from '@vyrnforge/react/icon';
import { codeIcon } from '@vyrnforge/icons/code';

export function StudioHeader({ title }: { title: string }) {
  return <Flow as="header" direction="inline" wrap="wrap" align="center" justify="space-between" gap="sm" className="vf-docs-developer-studio-header">
    <Flow direction="inline" align="center" gap="sm">
      <span className="vf-docs-studio-mark" aria-hidden="true"><Icon icon={codeIcon} /></span>
      <Flow gap="xs">
        <Text variant="body-sm" tone="secondary">Developer Studio</Text>
        <Text as="h3" variant="heading-lg">{title}</Text>
      </Flow>
    </Flow>
    <Flow direction="inline" align="center" wrap="wrap" gap="xs">
      <span className="vf-docs-studio-language"><Text as="span" variant="label-md">React / TSX</Text></span>
      <Text as="span" variant="body-sm" className="vf-docs-studio-live">Live component</Text>
    </Flow>
  </Flow>;
}
