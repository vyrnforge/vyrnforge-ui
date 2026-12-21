import { Code, CodeBlock } from '@vyrnforge/react/code';
import { Flow } from '@vyrnforge/react/layout';
import type { TextVariant } from '@vyrnforge/react/text';
import {
  attribute,
  content,
  importLine,
  markup,
  snippet,
  type Configuration,
  type PreviewProps,
} from '../../../../../tooling/studio/authoring.tsx';

type CodeConfig = Configuration & { label: string; variant: TextVariant | 'default'; presentation: 'block' | 'inline' };

export default {
  studio: true,
  previewEvents: false,
  configurationRules: {
    variant: { available: (c: Configuration) => c.presentation === 'inline', hideWhenUnavailable: true },
  },
  Preview({ config }: PreviewProps) {
    const c = config as CodeConfig;
    return c.presentation === 'block' ? (
      <Flow gap="sm" style={{ inlineSize: '100%', minInlineSize: 0 }}>
        <CodeBlock>{c.label}</CodeBlock>
      </Flow>
    ) : (
      <Code {...(c.variant === 'default' ? {} : { variant: c.variant })}>{c.label}</Code>
    );
  },
  source: (configuration: Configuration) => {
    const c = configuration as CodeConfig;
    const component = c.presentation === 'block' ? 'CodeBlock' : 'Code';
    const props = c.presentation === 'inline' ? [attribute('variant', c.variant, 'default')] : [];
    return snippet([importLine(component, 'code')], markup(component, props, content(c.label)));
  },
};
