import type { ComponentProps } from 'react';
import { Divider, type DividerProps } from '@vyrnforge/react/divider';
import { List, ListItem, type ListProps } from '@vyrnforge/react/list';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import dividerStudio from '../../../../../../../product/components/composition-primitives/divider/docs/studio.json' with { type: 'json' };
import listStudio from '../../../../../../../product/components/composition-primitives/list/docs/studio.json' with { type: 'json' };
import { importLine, attribute, content, markup, snippet } from './helpers.tsx';

import type { Configuration } from '../../../../../playground-config.mjs';
import type { StudioAdapter } from '../model.ts';
type PreviewProps = ComponentProps<StudioAdapter['Preview']>;

type DividerConfig = Configuration & {
  orientation: NonNullable<DividerProps['orientation']>;
  textAlign: NonNullable<DividerProps['textAlign']>;
  textDirection: NonNullable<DividerProps['textDirection']>;
  label: string;
};
type ListConfig = Configuration & Required<Pick<ListProps, 'as' | 'variant' | 'size' | 'spacing' | 'marker' | 'gutter' | 'dividerInset' | 'indent' | 'start'>>;

function dividerProps(config: DividerConfig) {
  return { orientation: config.orientation, textAlign: config.textAlign,
    ...(config.orientation === 'vertical' && config.label.trim() ? { textDirection: config.textDirection } : {}),
    children: config.label };
}
function DividerPreview({ config }: PreviewProps) {
  return <Flow direction={config.orientation === 'vertical' ? 'inline' : 'block'} gap="md" style={{ inlineSize: '100%', maxInlineSize: '20rem' }}>
    <Text>Draft</Text>
    <Divider {...dividerProps(config as DividerConfig)} />
    <Text>Published</Text>
  </Flow>;
}
export const dividerPlayground = {
  recipeUnit: 'component:divider',
  studio: true,
  compactPresets: true,
  previewEvents: false,
  ...bindStudioConfiguration(resolveStudioConfiguration(dividerStudio.configuration), {
    "textAlign": { available: (config: Configuration) => Boolean(String(config.label).trim()), hideWhenUnavailable: true },
    "textDirection": { available: (config: Configuration) => config.orientation === 'vertical' && Boolean(String(config.label).trim()), hideWhenUnavailable: true },
  }),
  Preview: DividerPreview,
  source(configuration: Configuration) {
    const config = configuration as DividerConfig;
    const props = dividerProps(config);
    return snippet([importLine('Divider', 'divider')],
      markup('Divider', [attribute('orientation', props.orientation, 'horizontal'),
        config.label.trim() ? attribute('textAlign', props.textAlign, 'center') : '',
        props.textDirection ? attribute('textDirection', props.textDirection, 'top-to-bottom') : ''],
      config.label.trim() ? content(config.label) : undefined));
  },
} satisfies StudioAdapter & { recipeUnit: string };
const listItems = ['Design tokens', 'Components', 'Documentation'];
function listProps(config: ListConfig) {
  return { as: config.as, variant: config.variant, size: config.size, spacing: config.spacing,
    marker: config.marker, gutter: config.gutter, indent: config.indent, dividerInset: config.dividerInset,
    ...(config.as === 'ol' && config.start !== 1 ? { start: config.start } : {}) };
}
function ListPreview({ config }: PreviewProps) {
  return <List {...listProps(config as ListConfig)} aria-label="Project areas" style={{ inlineSize: '100%', maxInlineSize: '20rem' }}>
    {listItems.map(item => <ListItem key={item}>{item}</ListItem>)}
  </List>;
}
export const listPlayground = {
  recipeUnit: 'component:list',
  studio: true,
  compactPresets: true,
  ...bindStudioConfiguration(resolveStudioConfiguration(listStudio.configuration), {
    "dividerInset": { available: (config: Configuration) => config.variant !== 'plain', hideWhenUnavailable: true },
    "start": { available: (config: Configuration) => config.as === 'ol', hideWhenUnavailable: true },
  }),
  Preview: ListPreview,
  source(config: Configuration) {
    const props = listProps(config as ListConfig);
    return snippet(["import { List, ListItem } from '@vyrnforge/react/list';"],
      markup('List', [attribute('as', props.as, 'ul'), attribute('variant', props.variant, 'plain'),
        attribute('size', props.size, 'md'), attribute('spacing', props.spacing, 'none'),
        attribute('marker', props.marker, 'none'), attribute('gutter', props.gutter, 'auto'),
        attribute('indent', props.indent, 'none'), attribute('start', props.start, undefined),
        attribute('dividerInset', props.dividerInset, 'none'), 'aria-label="Project areas"'],
      listItems.map(item => markup('ListItem', [], item)).join('\n')));
  },
} satisfies StudioAdapter & { recipeUnit: string };
