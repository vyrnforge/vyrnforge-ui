import { createElement as h } from 'react';
import { Button } from '@vyrnforge/react/button';
import { checkIcon } from '@vyrnforge/icons/check';
import { heartIcon } from '@vyrnforge/icons/heart';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';
import { Icon } from '@vyrnforge/react/icon';
import { userIcon } from '@vyrnforge/icons/user';
import { AutoGrid, Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import textStudio from '../../../../../../../product/components/elemental-primitives/typography/text/docs/studio.json' with { type: 'json' };
import codeStudio from '../../../../../../../product/components/elemental-primitives/typography/code/docs/studio.json' with { type: 'json' };
import kbdStudio from '../../../../../../../product/components/elemental-primitives/typography/kbd/docs/studio.json' with { type: 'json' };
import iconStudio from '../../../../../../../product/components/elemental-primitives/media/icon/docs/studio.json' with { type: 'json' };
import imageStudio from '../../../../../../../product/components/elemental-primitives/media/image/docs/studio.json' with { type: 'json' };
import layoutStudio from '../../../../../../../product/components/composition-primitives/layout/docs/studio.json' with { type: 'json' };
import toggleGroupStudio from '../../../../../../../product/components/composite-widgets/choice-value/toggle-group/docs/studio.json' with { type: 'json' };
import { Image } from '@vyrnforge/react/image';
import { Code, CodeBlock } from '@vyrnforge/react/code';
import { Kbd } from '@vyrnforge/react/kbd';
import { ToggleGroupRoot, ToggleGroupItem } from '@vyrnforge/react/toggle-group';
import { importLine, label, flag, attribute, content, indent, markup, snippet, iconImports, measurementSpecimen } from './helpers.mjs';

export const textPlayground = {
  recipeUnit: 'component:text',
  studio: true,
  ...resolveStudioConfiguration(textStudio.configuration),
  Preview: ({config:c}) => h(Text,{as:c.as,variant:c.variant,tone:c.tone},label(c,'Readable content')),
  source: c => snippet([importLine('Text','text')],markup('Text',[attribute('as',c.as),attribute('variant',c.variant),attribute('tone',c.tone)],content(label(c,'Readable content')))),
};
export const codePlayground = {
  recipeUnit: 'component:code',
  studio:true,
  ...resolveStudioConfiguration(codeStudio.configuration),
  Preview:({config:c})=>h(Flow,{gap:'sm',style:{inlineSize:'100%',minInlineSize:0}},h(Code,null,label(c,'npm run build')),c.block?h(CodeBlock,null,label(c,'npm run build')):null),
  source:c=>snippet([importLine(c.block?'Code, CodeBlock':'Code','code')],c.block?'<>'+'\n'+indent(markup('Code',[],content(label(c,'npm run build'))),2)+'\n'+indent(markup('CodeBlock',[],content(label(c,'npm run build'))),2)+'\n</>':markup('Code',[],content(label(c,'npm run build')))),
};
export const kbdPlayground = {
  recipeUnit: 'component:kbd',
  studio:true,measurementZoom:'2',
  ...resolveStudioConfiguration(kbdStudio.configuration),
  Preview:({config:c})=>measurementSpecimen(h(Kbd,null,label(c,'Ctrl'))),
  source:c=>snippet([importLine('Kbd','kbd')],markup('Kbd',[],content(label(c,'Ctrl')))),
};
const studioIcons = {bookmark:[bookmarkIcon,'bookmarkIcon'],heart:[heartIcon,'heartIcon'],check:[checkIcon,'checkIcon'],user:[userIcon,'userIcon']};
export const iconPlayground = {
  recipeUnit: 'component:icon',
  studio:true,measurementZoom:'3',measurementControls:()=>['size'],
  ...resolveStudioConfiguration(iconStudio.configuration),
  Preview:({config:c})=>measurementSpecimen(h(Icon,{icon:studioIcons[c.icon][0],size:c.size,variant:c.variant,shape:c.shape,tone:c.tone,label:c.label.trim()||undefined})),
  source:c=>snippet(iconImports(studioIcons[c.icon][1],c.icon),markup('Icon',['icon={'+studioIcons[c.icon][1]+'}',attribute('size',c.size),attribute('variant',c.variant),attribute('shape',c.shape),attribute('tone',c.tone),c.label.trim()?attribute('label',c.label.trim()):''])),
};
const studioImageSource = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='320' viewBox='0 0 640 320'%3E%3Crect width='640' height='320' fill='%23c4d6e8'/%3E%3Ccircle cx='495' cy='96' r='45' fill='%23f3dc91'/%3E%3Cpath d='M0 260 210 100 410 265 500 195 640 295V320H0Z' fill='%235b8071'/%3E%3C/svg%3E";
export const imagePlayground = {
  recipeUnit: 'component:image',
  studio:true,
  ...resolveStudioConfiguration(imageStudio.configuration),
  Preview:({config:c})=>h(Image,{src:studioImageSource,alt:c.label,width:Number(c.width),height:Number(c.width)/2,loading:c.loading,decoding:c.decoding}),
  source:c=>snippet([importLine('Image','image')],markup('Image',[attribute('src',studioImageSource),attribute('alt',c.label),'width={'+c.width+'}','height={'+Number(c.width)/2+'}',attribute('loading',c.loading),attribute('decoding',c.decoding)])),
};
const layoutChildren = () => ['First','Second','Third'].map(name=>h(Button,{key:name,variant:'secondary'},name));
export const layoutPlayground = {
  recipeUnit: 'component:layout',
  studio:true,canvas:'wide',
  ...resolveStudioConfiguration(layoutStudio.configuration),
  Preview:({config:c})=>h(Flow,{direction:c.direction,wrap:c.wrap,gap:c.gap,align:c.align,justify:c.justify,style:{inlineSize:'100%',minInlineSize:0}},c.mode==='grid'?h(AutoGrid,{gap:c.gap,minItemSize:c.minItemSize,style:{inlineSize:'100%',minInlineSize:0}},layoutChildren()):layoutChildren()),
  source:c=>{const buttons=['First','Second','Third'].map(v=>markup('Button',[attribute('variant','secondary')],v)).join('\n');return snippet([importLine(c.mode==='grid'?'Flow, AutoGrid':'Flow','layout'),importLine('Button','button')],markup('Flow',[attribute('direction',c.direction),attribute('wrap',c.wrap),attribute('gap',c.gap),attribute('align',c.align),attribute('justify',c.justify)],c.mode==='grid'?markup('AutoGrid',[attribute('gap',c.gap),attribute('minItemSize',c.minItemSize)],buttons):buttons));},
};
const periods = ['day', 'week', 'month'];
const periodLabel = value => value[0].toUpperCase() + value.slice(1);
const groupValue = c => c.type === 'single' ? c.selected : periods.filter(value => c[value + 'Selected']);
export const toggleGroupPlayground = {
  recipeUnit: 'component:toggle-group',
  studio: true,
  previewOwnedFields: ['selected', 'daySelected', 'weekSelected', 'monthSelected'],
  reportsValueChanges: true,
  ...bindStudioConfiguration(resolveStudioConfiguration(toggleGroupStudio.configuration), {
    selected: { available: c => c.type === 'single', hideWhenUnavailable: true },
    daySelected: { available: c => c.type === 'multiple', hideWhenUnavailable: true },
    weekSelected: { available: c => c.type === 'multiple', hideWhenUnavailable: true },
    monthSelected: { available: c => c.type === 'multiple', hideWhenUnavailable: true },
  }),
  Preview: ({ config: c, update, report }) => h(ToggleGroupRoot, {
    type: c.type, value: groupValue(c), 'aria-label': 'Period',
    onValueChange: value => {
      if (Array.isArray(value)) {
        for (const period of periods) {
          const selected = value.includes(period);
          if (c[period + 'Selected'] !== selected) update(period + 'Selected', selected);
        }
      } else update('selected', value);
      report?.('onValueChange', { value });
    },
  }, periods.map(value => h(ToggleGroupItem, { key: value, value, disabled: value === 'month' && c.disabled }, periodLabel(value)))),
  source: c => snippet([importLine('ToggleGroupRoot, ToggleGroupItem', 'toggle-group')],
    markup('ToggleGroupRoot', [attribute('type', c.type), 'defaultValue={' + JSON.stringify(groupValue(c)) + '}', attribute('aria-label', 'Period')],
      periods.map(value => markup('ToggleGroupItem', [attribute('value', value), flag('disabled', value === 'month' && c.disabled)], periodLabel(value))).join('\n'))),
};
