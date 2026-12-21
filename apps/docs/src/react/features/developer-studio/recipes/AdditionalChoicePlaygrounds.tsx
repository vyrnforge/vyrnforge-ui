import { useState, type ComponentProps } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { resolveStudioConfiguration } from '../../../../../build-support/studio-configuration.mjs';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import rangeSliderStudio from '../../../../../../../product/components/composite-widgets/choice-value/range-slider/docs/studio.json' with { type: 'json' };
import segmentedControlStudio from '../../../../../../../product/components/composite-widgets/choice-value/segmented-control/docs/studio.json' with { type: 'json' };
import listboxStudio from '../../../../../../../product/components/composite-widgets/collection-selection/listbox/docs/studio.json' with { type: 'json' };
import multiSelectStudio from '../../../../../../../product/components/composite-widgets/collection-selection/multi-select/docs/studio.json' with { type: 'json' };
import tagGroupStudio from '../../../../../../../product/components/composite-widgets/collection-selection/tag-group/docs/studio.json' with { type: 'json' };
import toolbarStudio from '../../../../../../../product/components/composite-widgets/commands-actions/toolbar/docs/studio.json' with { type: 'json' };
import { RangeSliderRoot } from '@vyrnforge/react/range-slider';
import { SegmentedControlRoot, SegmentedControlItem } from '@vyrnforge/react/segmented-control';
import { ListboxRoot, ListboxOption } from '@vyrnforge/react/listbox';
import { MultiSelectRoot, MultiSelectTrigger, MultiSelectContent, MultiSelectOption, MultiSelectSelection } from '@vyrnforge/react/multi-select';
import { TagGroupRoot, TagGroupItem } from '@vyrnforge/react/tag-group';
import { Chip, type ChipProps } from '@vyrnforge/react/chip';
import { ToolbarRoot, ToolbarButton, ToolbarSeparator, type ToolbarRootProps } from '@vyrnforge/react/toolbar';
import { importLine, label, flag, attribute, content, markup, snippet } from './helpers.tsx';

import type { Configuration, CollectionItem } from '../../../../../playground-config.mjs';
import type { StudioAdapter } from '../model.ts';
type PreviewProps = ComponentProps<StudioAdapter['Preview']>;
type RangeConfig = Configuration & { startLabel: string; endLabel: string; start: number; end: number; min: number; max: number; step: string | number; disabled: boolean };
type ChoiceConfig = Configuration & { selected: string; mode: 'single' | 'multiple'; disableOption: boolean; disabled: boolean; size: string; selectionSummary: boolean; emptySummaryLabel: string };
type TagConfig = Configuration & Required<Pick<ChipProps, 'size' | 'variant' | 'tone' | 'wrap'>> & { tags: readonly CollectionItem[]; gap: string; groupName: string; removable: boolean };
type ToolbarConfig = Configuration & { orientation: NonNullable<ToolbarRootProps['orientation']>; disabled: boolean; separator: boolean };

const selectOptions=['React','Vue','Angular'];
const normalizedSelection=(c: ChoiceConfig)=>[...new Set(c.selected.split(',').map(v=>v.trim()).filter(v=>selectOptions.includes(v)))];
const optionsMarkup=(component: string,options: readonly string[],disabled: boolean)=>options.map(v=>markup(component,[attribute('value',v),flag('disabled',disabled&&v==='Vue')],v)).join('\n');
const multiSelectSummaryItems = selectOptions.map(value=>({value,label:value,removeLabel:'Remove '+value}));
const multiSelectSummaryProps = (c: ChoiceConfig) => ({items:multiSelectSummaryItems,label:'Selected frameworks',emptyLabel:c.emptySummaryLabel.trim()||'None selected',locale:'en'});
function listboxValue(c: ChoiceConfig){const values=normalizedSelection(c);return c.mode==='multiple'?values:values[0]??'';}
const chipTones = ['neutral','accent','danger','success','warning','info'] as const;
type ChipTone = typeof chipTones[number];
function tagToneValue(value: unknown): ChipTone | 'inherit' {
  return chipTones.find(tone => tone === value) ?? 'inherit';
}
const tagsFor=(c: TagConfig)=>c.tags.map(item=>({id:item.id,label:String(item.values.label ?? '').trim()||'New tag',tone:tagToneValue(item.values.tone)}));
const tagGap=(c: TagConfig)=>'var(--vf-space-'+c.gap+')';
const tagTone=(c: TagConfig,tag: ReturnType<typeof tagsFor>[number])=>tag.tone==='inherit'?c.tone:tag.tone;
const tagName=(c: TagConfig)=>c.groupName.trim()||'Project tags';
function TagStudio({config,report,update}: PreviewProps){
  const c = config as TagConfig;
  return <TagGroupRoot aria-label={tagName(c)} style={{ gap: tagGap(c) }}>
    {tagsFor(c).map(tag => {
      const props = { size: c.size, variant: c.variant, tone: tagTone(c,tag), wrap: c.wrap };
      return <TagGroupItem key={tag.id}>
        {c.removable ? <Chip {...props} removeLabel={'Remove '+tag.label} onRemove={() => {
          update('tags', c.tags.filter(item=>item.id!==tag.id)); report?.('onRemove',{removed:tag.label,id:tag.id});
        }}>{tag.label}</Chip> : <Chip {...props}>{tag.label}</Chip>}
      </TagGroupItem>;
    })}
  </TagGroupRoot>;
}
// Keep requested interval data identical in preview and copied usage. The real
// RangeSlider normalizes bounds and endpoint ordering/snapping in both cases.
function rangeSliderProps(c: RangeConfig) {
  const startLabel = c.startLabel.trim() || 'Minimum price';
  const requestedEnd = c.endLabel.trim() || 'Maximum price';
  return {value:[c.start,c.end] as const,min:c.min,max:c.max,step:Number(c.step),
    startLabel,endLabel:requestedEnd===startLabel?requestedEnd+' (upper)':requestedEnd,disabled:c.disabled};
}
export const additionalChoicePlaygrounds = {
  'range-slider':{
    studio:true,compactPresets:true,reportsValueChanges:true,...resolveStudioConfiguration(rangeSliderStudio.configuration),
    Preview({config,update,report}: PreviewProps) {
      const c = config as RangeConfig;
      return <RangeSliderRoot {...rangeSliderProps(c)} style={{inlineSize:'100%'}} onValueChange={v=>{update('start',v[0]);update('end',v[1]);report?.('onValueChange',{value:v});}} />;
    },
    source: (configuration: Configuration) => {
      const c = configuration as RangeConfig;
      const p=rangeSliderProps(c);
      return snippet([importLine('RangeSliderRoot','range-slider')],markup('RangeSliderRoot',[
        'defaultValue={'+JSON.stringify(p.value)+'}',p.min===0?'':'min={'+p.min+'}',p.max===100?'':'max={'+p.max+'}',
        'step={'+p.step+'}',attribute('startLabel',p.startLabel),attribute('endLabel',p.endLabel),
        flag('disabled',p.disabled),'style={{ inlineSize: "100%" }}']));
    },
  },
  'segmented-control':{
    studio:true,compactPresets:true,reportsValueChanges:true,...resolveStudioConfiguration(segmentedControlStudio.configuration),
    Preview({config,update,report}: PreviewProps) {
      const c = config as ChoiceConfig;
      return <SegmentedControlRoot value={c.selected} aria-label="View" data-vf-control-size={c.size === 'inherit' ? undefined : c.size} onValueChange={v=>{update('selected',v);report?.('onValueChange',{value:v});}}>
        {['List','Grid'].map(v=><SegmentedControlItem key={v} value={v} disabled={c.disabled&&v==='Grid'}>{v}</SegmentedControlItem>)}
      </SegmentedControlRoot>;
    },
    source: (configuration: Configuration) => { const c = configuration as ChoiceConfig; return snippet([importLine('SegmentedControlRoot, SegmentedControlItem','segmented-control')],markup('SegmentedControlRoot',[attribute('defaultValue',c.selected),'aria-label="View"',attribute('data-vf-control-size',c.size,'inherit')],['List','Grid'].map(v=>markup('SegmentedControlItem',[attribute('value',v),flag('disabled',c.disabled&&v==='Grid')],v)).join('\n'))); },
  },
  listbox:{
    studio:true,compactPresets:true,reportsValueChanges:true,...resolveStudioConfiguration(listboxStudio.configuration),
    Preview({config,update,report}: PreviewProps) {
      const c = config as ChoiceConfig;
      const value = listboxValue(c);
      const selection = Array.isArray(value) ? { selectionMode: 'multiple' as const, value } : { selectionMode: 'single' as const, value };
      return <ListboxRoot {...selection} aria-label="Frameworks" style={{inlineSize:'100%',maxInlineSize:'18rem'}} onValueChange={(v: string | string[])=>{update('selected',Array.isArray(v)?v.join(', '):v);report?.('onValueChange',{value:v});}}>
        {selectOptions.map(v=><ListboxOption key={v} value={v} disabled={c.disableOption&&v==='Vue'}>{v}</ListboxOption>)}
      </ListboxRoot>;
    },
    source: (configuration: Configuration) => { const c = configuration as ChoiceConfig; return snippet([importLine('ListboxRoot, ListboxOption','listbox')],markup('ListboxRoot',[attribute('selectionMode',c.mode),'defaultValue={'+JSON.stringify(listboxValue(c))+'}','aria-label="Frameworks"','style={{ inlineSize: "100%", maxInlineSize: "18rem" }}'],optionsMarkup('ListboxOption',selectOptions,c.disableOption))); },
  },
  'multi-select':{
    studio:true,compactPresets:true,reportsValueChanges:true,...bindStudioConfiguration(resolveStudioConfiguration(multiSelectStudio.configuration), {
      emptySummaryLabel:{available:(c: Configuration)=>c.selectionSummary===true,hideWhenUnavailable:true},
    }),
    Preview({config,update,report}: PreviewProps) {
      const c = config as ChoiceConfig;
      return <MultiSelectRoot value={normalizedSelection(c)} disabled={c.disabled} selectionSummary={c.selectionSummary} onValueChange={v=>{update('selected',v.join(', '));report?.('onValueChange',{value:v});}}>
        <MultiSelectTrigger>{label(c,'Choose frameworks')}</MultiSelectTrigger>
        <MultiSelectContent aria-label="Frameworks">{selectOptions.map(v=><MultiSelectOption key={v} value={v} disabled={c.disableOption&&v==='Vue'}>{v}</MultiSelectOption>)}</MultiSelectContent>
        {c.selectionSummary ? <MultiSelectSelection {...multiSelectSummaryProps(c)} /> : null}
      </MultiSelectRoot>;
    },
    source: (configuration: Configuration) => {
      const c = configuration as ChoiceConfig;
      const summary=multiSelectSummaryProps(c);
      return snippet([importLine('MultiSelectRoot, MultiSelectTrigger, MultiSelectContent, MultiSelectOption'+(c.selectionSummary?', MultiSelectSelection':''),'multi-select')],
        markup('MultiSelectRoot',['defaultValue={'+JSON.stringify(normalizedSelection(c))+'}',flag('disabled',c.disabled),flag('selectionSummary',c.selectionSummary)],
          [markup('MultiSelectTrigger',[],content(label(c,'Choose frameworks'))),markup('MultiSelectContent',['aria-label="Frameworks"'],optionsMarkup('MultiSelectOption',selectOptions,c.disableOption)),
            c.selectionSummary?markup('MultiSelectSelection',['items={'+JSON.stringify(summary.items,null,2)+'}',attribute('label',summary.label),attribute('emptyLabel',summary.emptyLabel),attribute('locale',summary.locale)]):''].filter(Boolean).join('\n')));
    },
  },
  'tag-group':{
    studio:true,reportsValueChanges:true,...resolveStudioConfiguration(tagGroupStudio.configuration),
    Preview:TagStudio,
    source: (configuration: Configuration) => {
      const c = configuration as TagConfig;
      const attrs=[attribute('size',c.size,'md'),attribute('variant',c.variant,'filled'),flag('wrap',c.wrap)];
      const rootAttrs=[attribute('aria-label',tagName(c)),'style={{ gap: '+JSON.stringify(tagGap(c))+' }}'];
      const tags=tagsFor(c);
      const body=c.removable
        ? '{tags.map(tag => (\n  <TagGroupItem key={tag.id}>\n    <Chip '+[...attrs.filter(Boolean),'tone={tag.tone}','removeLabel={"Remove " + tag.label}','onRemove={() => setTags(items => items.filter(item => item.id !== tag.id))}'].join(' ')+'>{tag.label}</Chip>\n  </TagGroupItem>\n))}'
        : tags.map(tag=>markup('TagGroupItem',[],markup('Chip',[...attrs,attribute('tone',tagTone(c,tag),'neutral')],content(tag.label)))).join('\n');
      return snippet([importLine('TagGroupRoot, TagGroupItem','tag-group'),importLine('Chip','chip'),...(c.removable?["import { useState } from 'react';", "import type { ChipTone } from '@vyrnforge/react/chip';"]:[])],
        markup('TagGroupRoot',rootAttrs,body),c.removable?{setup:['const [tags, setTags] = useState<Array<{ id: string; label: string; tone: ChipTone }>>('+JSON.stringify(tags.map(tag=>({...tag,tone:tagTone(c,tag)})))+');']}:{}); 
    },
  },
  toolbar:{
    studio:true,compactPresets:true,...resolveStudioConfiguration(toolbarStudio.configuration),
    Preview({config,report}: PreviewProps) {
      const c = config as ToolbarConfig;
      return <ToolbarRoot aria-label="Formatting" orientation={c.orientation}>
        <ToolbarButton onClick={()=>report?.('onClick',{action:'bold'})}>Bold</ToolbarButton>
        <ToolbarButton disabled={c.disabled} onClick={()=>report?.('onClick',{action:'italic'})}>Italic</ToolbarButton>
        {c.separator ? <ToolbarSeparator /> : null}
        <ToolbarButton onClick={()=>report?.('onClick',{action:'link'})}>Link</ToolbarButton>
      </ToolbarRoot>;
    },
    source: (configuration: Configuration) => { const c = configuration as ToolbarConfig; return snippet([importLine(c.separator?'ToolbarRoot, ToolbarButton, ToolbarSeparator':'ToolbarRoot, ToolbarButton','toolbar')],markup('ToolbarRoot',['aria-label="Formatting"',attribute('orientation',c.orientation)], [markup('ToolbarButton',[],'Bold'),markup('ToolbarButton',[flag('disabled',c.disabled)],'Italic'),c.separator?markup('ToolbarSeparator',[]):'',markup('ToolbarButton',[],'Link')].filter(Boolean).join('\n'))); },
  },
} satisfies Record<string, StudioAdapter>;
