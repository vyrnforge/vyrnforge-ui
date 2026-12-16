import { useState, type ComponentProps, type CSSProperties } from 'react';
import { Button } from '@vyrnforge/react/button';
import { checkIcon } from '@vyrnforge/icons/check';
import { heartIcon } from '@vyrnforge/icons/heart';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';
import { Icon, type IconProps } from '@vyrnforge/react/icon';
import { userIcon } from '@vyrnforge/icons/user';
import { AutoGrid, Flow, type FlowProps } from '@vyrnforge/react/layout';
import { Text, type TextElement, type TextVariant, type TextTone } from '@vyrnforge/react/text';
import { colors } from '@vyrnforge/react';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import textStudio from '../../../../../../../product/components/elemental-primitives/typography/text/docs/studio.json' with { type: 'json' };
import codeStudio from '../../../../../../../product/components/elemental-primitives/typography/code/docs/studio.json' with { type: 'json' };
import kbdStudio from '../../../../../../../product/components/elemental-primitives/typography/kbd/docs/studio.json' with { type: 'json' };
import iconStudio from '../../../../../../../product/components/elemental-primitives/media/icon/docs/studio.json' with { type: 'json' };
import imageStudio from '../../../../../../../product/components/elemental-primitives/media/image/docs/studio.json' with { type: 'json' };
import layoutStudio from '../../../../../../../product/components/composition-primitives/layout/docs/studio.json' with { type: 'json' };
import toggleGroupStudio from '../../../../../../../product/components/composite-widgets/choice-value/toggle-group/docs/studio.json' with { type: 'json' };
import { Image, type ImageProps } from '@vyrnforge/react/image';
import { StudioImagePreview } from '../components/StudioImagePreview.tsx';
import { Code, CodeBlock } from '@vyrnforge/react/code';
import { Kbd } from '@vyrnforge/react/kbd';
import { ToggleGroupRoot, ToggleGroupItem } from '@vyrnforge/react/toggle-group';
import { importLine, label, flag, attribute, content, markup, snippet, iconImports, measurementSpecimen, studioMediaProps, studioMediaAttributes, studioMediaRules } from './helpers.tsx';

import type { Configuration, CollectionItem, Field } from '../../../../../playground-config.mjs';
import type { StudioAdapter } from '../model.ts';
type PreviewProps = ComponentProps<StudioAdapter['Preview']>;
type TextConfig = Configuration & { as: TextElement; variant: TextVariant; tone: TextTone | 'inherit'; label: string; abbreviationTitle: string; dateTime: string };
type CodeConfig = Configuration & { presentation: 'block' | 'inline'; label: string; variant: TextVariant | 'default' };
type IconConfig = Configuration & Required<Pick<IconProps, 'size' | 'variant' | 'shape' | 'tone' | 'label'>> & { icon: keyof typeof studioIcons };
type ImageConfig = Configuration & { aspectRatio: string; objectFit: NonNullable<CSSProperties['objectFit']>; objectPosition: string; decorative: boolean; alt: string; width: number };
type LayoutConfig = Configuration & Required<Pick<FlowProps<'div'>, 'direction' | 'wrap' | 'gap' | 'align' | 'justify'>> & { mode: 'flow' | 'grid'; minItemSize: string };
type ToggleConfig = Configuration & { type: 'single' | 'multiple'; controlled: boolean; requiredSelection: boolean; artwork: string; size: string; groupName: string; items: readonly CollectionItem[] };

export const textPlayground = {
  recipeUnit: 'component:text',
  studio: true, previewEvents: false,
  ...bindStudioConfiguration(resolveStudioConfiguration(textStudio.configuration), {
    abbreviationTitle:{available:(c:Configuration)=>c.as==='abbr',hideWhenUnavailable:true},
    dateTime:{available:(c:Configuration)=>c.as==='time',hideWhenUnavailable:true},
  }),
  Preview({ config }: PreviewProps) {
    const c = config as TextConfig;
    const props = {variant:c.variant,...(c.tone==='inherit'?{}:{tone:c.tone}),
      ...(c.tone==='onAccent'?{style:{backgroundColor:colors.accent}}:{})};
    const children=label(c,'Readable content');
    if(c.as==='figcaption') return <figure><Text as="p">Figure content</Text><Text as="figcaption" {...props}>{children}</Text></figure>;
    if(c.as==='time') return <Text as="time" {...props} dateTime={c.dateTime.trim()||'2026-01-01'}>{children}</Text>;
    if(c.as==='abbr') return <Text as="abbr" {...props} {...(c.abbreviationTitle.trim()?{title:c.abbreviationTitle.trim()}:{})}>{children}</Text>;
    return <Text as={c.as} {...props}>{children}</Text>;
  },
  source: (configuration: Configuration) => {
    const c = configuration as TextConfig;
    const text=markup('Text',[attribute('as',c.as),attribute('variant',c.variant),
      attribute('tone',c.tone,'inherit'),c.tone==='onAccent'?'style={{ backgroundColor: colors.accent }}':'',
      c.as==='time'?attribute('dateTime',c.dateTime.trim()||'2026-01-01'):'',
      c.as==='abbr'&&c.abbreviationTitle.trim()?attribute('title',c.abbreviationTitle.trim()):''],content(label(c,'Readable content')));
    return snippet([importLine('Text','text'),...(c.tone==='onAccent'?["import { colors } from '@vyrnforge/react';"]:[])],
      c.as==='figcaption'?markup('figure',[],markup('Text',['as="p"'],'Figure content')+'\n'+text):text);
  },
} satisfies StudioAdapter & { recipeUnit: string };
export const codePlayground = {
  recipeUnit: 'component:code',
  studio:true, previewEvents: false,
  ...bindStudioConfiguration(resolveStudioConfiguration(codeStudio.configuration), {
    variant: { available: (c: Configuration) => c.presentation === 'inline', hideWhenUnavailable: true },
  }),
  Preview({ config }: PreviewProps) {
    const c = config as CodeConfig;
    return c.presentation === 'block' ? <Flow gap="sm" style={{ inlineSize: '100%', minInlineSize: 0 }}><CodeBlock>{c.label}</CodeBlock></Flow> : <Code {...(c.variant === 'default' ? {} : { variant: c.variant })}>{c.label}</Code>;
  },
  source: (configuration: Configuration) => {
    const c = configuration as CodeConfig;
    return snippet([importLine(c.presentation==='block'?'CodeBlock':'Code','code')],markup(c.presentation==='block'?'CodeBlock':'Code',c.presentation==='inline'?[attribute('variant',c.variant,'default')]:[],content(c.label)));
  },
} satisfies StudioAdapter & { recipeUnit: string };
export const kbdPlayground = {
  recipeUnit: 'component:kbd',
  studio:true, previewEvents: false, measurementZoom:'2',
  ...resolveStudioConfiguration(kbdStudio.configuration),
  Preview: ({ config }: PreviewProps) => measurementSpecimen(<Kbd>{label(config, 'Ctrl')}</Kbd>),
  source: (c: Configuration) =>snippet([importLine('Kbd','kbd')],markup('Kbd',[],content(label(c,'Ctrl')))),
} satisfies StudioAdapter & { recipeUnit: string };
const studioIcons = {bookmark:[bookmarkIcon,'bookmarkIcon'],heart:[heartIcon,'heartIcon'],check:[checkIcon,'checkIcon'],user:[userIcon,'userIcon']} as const;
export const iconPlayground = {
  recipeUnit: 'component:icon',
  studio:true, compactPresets: true, previewEvents: false,measurementZoom:'3',measurementControls:()=>['size'],
  ...resolveStudioConfiguration(iconStudio.configuration),
  Preview({ config }: PreviewProps) {
    const c = config as IconConfig;
    return measurementSpecimen(<Icon icon={studioIcons[c.icon][0]} size={c.size} variant={c.variant} shape={c.shape} tone={c.tone} {...(c.label.trim() ? { label: c.label.trim() } : {})} />);
  },
  source: (configuration: Configuration) => {
    const c = configuration as IconConfig;
    return snippet(iconImports(studioIcons[c.icon][1],c.icon),markup('Icon',['icon={'+studioIcons[c.icon][1]+'}',attribute('size',c.size),attribute('variant',c.variant),attribute('shape',c.shape),attribute('tone',c.tone),c.label.trim()?attribute('label',c.label.trim()):'']));
  },
} satisfies StudioAdapter & { recipeUnit: string };
const studioImageSource = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='320' viewBox='0 0 640 320'%3E%3Crect width='640' height='320' fill='%23c4d6e8'/%3E%3Ccircle cx='495' cy='96' r='45' fill='%23f3dc91'/%3E%3Cpath d='M0 260 210 100 410 265 500 195 640 295V320H0Z' fill='%235b8071'/%3E%3C/svg%3E";
function imageStyle(c: ImageConfig): CSSProperties | undefined {
  if (c.aspectRatio === 'natural') return undefined;
  return { aspectRatio: c.aspectRatio, objectFit: c.objectFit, ...(c.objectFit === 'cover' && c.objectPosition !== 'center' ? {objectPosition:c.objectPosition} : {}) };
}
function imageProps(c: ImageConfig): ImageProps {
  const media = studioMediaProps(c,studioImageSource);
  const style = imageStyle(c);
  return {...media,alt:c.decorative ? '' : c.alt,width:c.width,
    ...(media.src === studioImageSource && !media.srcSet ? {height:c.width / 2} : {}),
    ...(style ? { style } : {})};
}
export const imagePlayground = {
  recipeUnit: 'component:image',
  studio:true, previewEvents:false,
  ...bindStudioConfiguration(resolveStudioConfiguration(imageStudio.configuration), {
    ...studioMediaRules(),
    alt:{available:(c: Configuration)=>!c.decorative,hideWhenUnavailable:true},
    objectFit:{available:(c: Configuration)=>c.aspectRatio!=='natural',hideWhenUnavailable:true},
    objectPosition:{available:(c: Configuration)=>c.aspectRatio!=='natural' && c.objectFit==='cover',hideWhenUnavailable:true},
  }),
  Preview: ({ config }: PreviewProps) => {
    const props=imageProps(config as ImageConfig);
    return props.src===studioImageSource&&!props.srcSet?<Image {...props}/>:<StudioImagePreview {...props}/>;
  },
  source(configuration: Configuration) {
    const c = configuration as ImageConfig;
    const props=imageProps(c);
    return snippet([importLine('Image','image')],markup('Image',[...studioMediaAttributes(props),attribute('alt',props.alt),
      attribute('width',props.width),attribute('height',props.height,undefined),
      props.style ? 'style={'+JSON.stringify(props.style)+'}' : '']));
  },
} satisfies StudioAdapter & { recipeUnit: string };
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
// Preserve each choice's identity as labels and public values are edited.
function toggleChoices(c: ToggleConfig) {
  const reserved = new Set(c.items.map(item => String(item.values.value ?? '').trim()).filter(Boolean));
  const used = new Set<string>();
  return c.items.map((item,index) => {
    let value = String(item.values.value ?? '').trim();
    if (!value || used.has(value)) {
      value = item.id;
      let suffix = 1;
      while (reserved.has(value) || used.has(value)) value = item.id + '-' + suffix++;
    }
    used.add(value);
    const iconPath = item.values.icon === 'heart' || item.values.icon === 'bookmark' || item.values.icon === 'user' ? item.values.icon : 'check';
    return { id:item.id, value, label:String(item.values.label ?? '').trim() || 'Choice ' + (index + 1),
      disabled:item.values.disabled === true, ariaDisabled:item.values.ariaDisabled === true, selected:item.values.selected === true, iconPath,
      icon:studioIcons[iconPath]?.[0], symbol:studioIcons[iconPath]?.[1],
      adjusted:value !== String(item.values.value ?? '').trim() };
  });
}
function reconcileToggleChoices(items: readonly CollectionItem[], c: Configuration) {
  if (c.type === 'multiple') return items;
  let selected = false;
  const reconciled=items.map(item => {
    if (!item.values.selected) return item;
    if (!selected) { selected = true; return item; }
    return { ...item, values: { ...item.values, selected:false } };
  });
  // Required selection is consumer policy, not a component prop. Establish
  // one initial value, preferring an enabled choice when available.
  if (!selected && c.controlled && c.requiredSelection) {
    const first = reconciled.find(item=>!item.values.disabled && !item.values.ariaDisabled) ?? reconciled[0];
    return reconciled.map(item=>item.id===first?.id?{...item,values:{...item.values,selected:true}}:item);
  }
  return reconciled;
}
function groupValue(c: ToggleConfig, items: ReturnType<typeof toggleChoices>) {
  const selected = items.filter(item => item.selected).map(item => item.value);
  return c.type === 'single' ? selected[0] ?? '' : selected;
}
const groupName = (c: ToggleConfig) => c.groupName.trim() || 'Period';
function ToggleGroupPreview({config,update,report}:PreviewProps) {
  const c = config as ToggleConfig;
  const items = toggleChoices(c);
  const iconOnly = c.artwork === 'icon only';
  const value = groupValue(c, items);
  const signature = (next: string | string[]) => JSON.stringify([c.type,c.controlled,next]);
  const [snapshot,setSnapshot] = useState(() => ({observed:signature(value),initial:value,revision:0}));
  // Native uncontrolled state is not replaced on activation. A change in
  // authored selection, identity or ownership intentionally starts a fresh specimen.
  if(snapshot.observed!==signature(value)) {
    setSnapshot({observed:signature(value),initial:value,revision:snapshot.revision+1});
  }
  const onValueChange = (next: string | string[]) => {
    report?.('onValueChange',{value:next});
    if (c.controlled && c.type==='single' && c.requiredSelection && next==='') return;
    const selected = new Set(Array.isArray(next) ? next : next ? [next] : []);
    const ids = new Set(items.filter(item => selected.has(item.value)).map(item => item.id));
    const nextItems = c.items.map(item => ({...item,values:{...item.values,selected:ids.has(item.id)}}));
    const ordered = items.filter(item=>selected.has(item.value)).map(item=>item.value);
    const observed = c.type==='single'?ordered[0]??'':ordered;
    setSnapshot(previous=>({...previous,observed:signature(observed)}));
    update('items', nextItems);
  };
  const choiceProps = Array.isArray(value)
    ? {type:'multiple' as const,...(c.controlled?{value}:{defaultValue:Array.isArray(snapshot.initial)?snapshot.initial:value})}
    : {type:'single' as const,...(c.controlled?{value}:{defaultValue:typeof snapshot.initial==='string'?snapshot.initial:value})};
  return <Flow gap="sm" align="center">
    <ToggleGroupRoot key={snapshot.revision} {...choiceProps} aria-label={groupName(c)} data-vf-control-size={c.size === 'inherit' ? undefined : c.size} onValueChange={onValueChange}>
      {items.map(item => <ToggleGroupItem key={item.id} value={item.value} disabled={item.disabled} aria-disabled={item.ariaDisabled || undefined}
        {...(iconOnly ? { 'data-vf-icon-only': '', 'aria-label': item.label } : {})}>
        {c.artwork !== 'none' ? <Icon icon={item.icon} /> : null}{iconOnly ? null : item.label}
      </ToggleGroupItem>)}
    </ToggleGroupRoot>
    {items.some(item => item.adjusted) ? <Text role="status" variant="body-sm" tone="secondary">Blank or duplicate values use a unique item ID in the preview and generated source.</Text> : null}
  </Flow>;
}
const toggleGroupConfiguration=resolveStudioConfiguration(toggleGroupStudio.configuration);
const toggleGroupFields=toggleGroupConfiguration.fields.map((field:Field)=>field.kind==='collection' && field.key==='items'
  ? {...field,itemFields:field.itemFields?.map((member:Field)=>member.key==='ariaDisabled'
    ? {...member,available:(item:Configuration)=>item.disabled!==true,hideWhenUnavailable:true}:member)}
  : field);
export const toggleGroupPlayground = {
  recipeUnit: 'component:toggle-group',
  studio: true,
  reportsValueChanges: true,
  ...bindStudioConfiguration({...toggleGroupConfiguration,fields:toggleGroupFields}, {
    requiredSelection:{available:(c:Configuration)=>c.type==='single' && c.controlled===true,hideWhenUnavailable:true},
    items: { normalizeItems: reconcileToggleChoices },
  }),
  Preview: ToggleGroupPreview,
  source: (configuration: Configuration) => {
    const c = configuration as ToggleConfig;
    const items = toggleChoices(c);
    const iconOnly = c.artwork === 'icon only';
    const initial = JSON.stringify(groupValue(c,items));
    return snippet([...(c.controlled?["import { useState } from 'react';"]:[]),importLine('ToggleGroupRoot, ToggleGroupItem','toggle-group'),
      ...(c.artwork !== 'none' ? items.flatMap(item=>iconImports(item.symbol,item.iconPath)) : [])],
      markup('ToggleGroupRoot',[attribute('type',c.type),c.controlled?'value={value}':'defaultValue={'+initial+'}',c.controlled?(c.requiredSelection&&c.type==='single'?'onValueChange={next => { if (next) setValue(next); }}':'onValueChange={setValue}') : '',attribute('aria-label',groupName(c)),attribute('data-vf-control-size',c.size,'inherit')],
        items.map(item=>markup('ToggleGroupItem',[attribute('value',item.value),flag('disabled',item.disabled),item.ariaDisabled?'aria-disabled={true}':'',
          iconOnly ? attribute('data-vf-icon-only','') : '',iconOnly ? attribute('aria-label',item.label) : ''],
          [c.artwork !== 'none' ? '<Icon icon={'+item.symbol+'} />' : '',iconOnly ? '' : content(item.label)].filter(Boolean).join('\n'))).join('\n')),
      c.controlled?{setup:['const [value, setValue] = useState'+(c.type==='multiple'?'<string[]>':'<string>')+'('+initial+');']}:{});
  },
} satisfies StudioAdapter & { recipeUnit: string };
