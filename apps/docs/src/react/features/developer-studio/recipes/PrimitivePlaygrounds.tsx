import { type ComponentProps } from 'react';
import { Button } from '@vyrnforge/react/button';
import { AutoGrid, Flow, type FlowProps } from '@vyrnforge/react/layout';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../build-support/studio-configuration.mjs';
import layoutStudio from '../../../../../../../product/components/composition-primitives/layout/docs/studio.json' with { type: 'json' };
import { importLine, attribute, markup, snippet } from './helpers.tsx';

import type { Configuration } from '../../../../../playground-config.mjs';
import type { StudioAdapter } from '../model.ts';
type PreviewProps = ComponentProps<StudioAdapter['Preview']>;
type LayoutConfig = Configuration & Required<Pick<FlowProps<'div'>, 'direction' | 'wrap' | 'gap' | 'align' | 'justify'>> & { mode: 'flow' | 'grid'; minItemSize: string };

const layoutChildren = () => ['First','Second','Third'].map(name => <Button key={name} variant="secondary">{name}</Button>);
export const layoutPlayground = {
  recipeUnit: 'component:layout',
  studio:true,canvas:'wide',compactPresets:true,previewEvents:false,
  // The authored profile targets a real Flow root, not an AutoGrid root.
  measurementAvailable: (c: Configuration) => c.mode === 'flow',
  ...bindStudioConfiguration(resolveStudioConfiguration(layoutStudio.configuration), {
    direction: { available: (c: Configuration) => c.mode === 'flow', hideWhenUnavailable: true },
    wrap: { available: (c: Configuration) => c.mode === 'flow', hideWhenUnavailable: true },
    align: { available: (c: Configuration) => c.mode === 'flow', hideWhenUnavailable: true },
    justify: { available: (c: Configuration) => c.mode === 'flow', hideWhenUnavailable: true },
    minItemSize: { available: (c: Configuration) => c.mode === 'grid', hideWhenUnavailable: true },
  }),
  Preview({ config }: PreviewProps) {
    const c = config as LayoutConfig;
    return c.mode === 'grid'
      ? <AutoGrid gap={c.gap} minItemSize={c.minItemSize} style={{ inlineSize: '100%', minInlineSize: 0 }}>{layoutChildren()}</AutoGrid>
      : <Flow direction={c.direction} wrap={c.wrap} gap={c.gap} align={c.align} justify={c.justify} style={{ inlineSize: '100%', minInlineSize: 0 }}>{layoutChildren()}</Flow>;
  },
  source: (configuration: Configuration) => {
    const c = configuration as LayoutConfig;
    const buttons=['First','Second','Third'].map(v=>markup('Button',[attribute('variant','secondary')],v)).join('\n');
    const name=c.mode==='grid'?'AutoGrid':'Flow';
    const props=c.mode==='grid'?[attribute('gap',c.gap),attribute('minItemSize',c.minItemSize)]
      :[attribute('direction',c.direction),attribute('wrap',c.wrap),attribute('gap',c.gap),attribute('align',c.align),attribute('justify',c.justify)];
    return snippet([importLine(name,'layout'),importLine('Button','button')],markup(name,props,buttons));
  },
} satisfies StudioAdapter & { recipeUnit: string };
