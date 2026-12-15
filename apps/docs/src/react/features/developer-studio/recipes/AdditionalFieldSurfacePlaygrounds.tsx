import { useId, type ComponentProps, type CSSProperties } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import colorPickerStudio from '../../../../../../../product/components/composite-widgets/compound-fields/color-picker/docs/studio.json' with { type: 'json' };
import fileUploaderStudio from '../../../../../../../product/components/composite-widgets/compound-fields/file-uploader/docs/studio.json' with { type: 'json' };
import otpFieldStudio from '../../../../../../../product/components/composite-widgets/compound-fields/otp-field/docs/studio.json' with { type: 'json' };
import passwordFieldStudio from '../../../../../../../product/components/composite-widgets/compound-fields/password-field/docs/studio.json' with { type: 'json' };
import searchFieldStudio from '../../../../../../../product/components/composite-widgets/compound-fields/search-field/docs/studio.json' with { type: 'json' };
import carouselStudio from '../../../../../../../product/components/composite-widgets/content-navigation/carousel/docs/studio.json' with { type: 'json' };
import accordionStudio from '../../../../../../../product/components/composite-widgets/disclosure-view-switching/accordion/docs/studio.json' with { type: 'json' };
import disclosureStudio from '../../../../../../../product/components/composite-widgets/disclosure-view-switching/disclosure/docs/studio.json' with { type: 'json' };
import splitPanelStudio from '../../../../../../../product/components/composite-widgets/interactive-layout/split-panel/docs/studio.json' with { type: 'json' };
import popoverStudio from '../../../../../../../product/components/composite-widgets/transient-surfaces/popover/docs/studio.json' with { type: 'json' };
import previewCardStudio from '../../../../../../../product/components/composite-widgets/transient-surfaces/preview-card/docs/studio.json' with { type: 'json' };
import fileInputStudio from '../../../../../../../product/components/interactive-controls/file-input/docs/studio.json' with { type: 'json' };
import linkStudio from '../../../../../../../product/components/interactive-controls/link/docs/studio.json' with { type: 'json' };
import { ColorPickerRoot, ColorPickerInput, ColorPickerTextInput, ColorPickerSwatch } from '@vyrnforge/react/color-picker';
import { FileUploaderRoot, FileUploaderInput, FileUploaderDropzone, FileUploaderList } from '@vyrnforge/react/file-uploader';
import { OTPFieldRoot, OTPFieldInput, type OTPFieldInputProps } from '@vyrnforge/react/otp-field';
import { PasswordFieldRoot, PasswordFieldInput, PasswordFieldToggle } from '@vyrnforge/react/password-field';
import { SearchFieldRoot, SearchFieldInput, SearchFieldClear } from '@vyrnforge/react/search-field';
import { CarouselRoot, CarouselViewport, CarouselSlide, CarouselPrevious, CarouselNext } from '@vyrnforge/react/carousel';
import { AccordionRoot, AccordionItem, AccordionHeader, AccordionTrigger, AccordionPanel } from '@vyrnforge/react/accordion';
import { DisclosureRoot, DisclosureTrigger, DisclosurePanel } from '@vyrnforge/react/disclosure';
import { SplitPanelRoot, SplitPanelPane, SplitPanelResizeHandle } from '@vyrnforge/react/split-panel';
import { PopoverRoot, PopoverTrigger, PopoverContent, type PopoverRootProps } from '@vyrnforge/react/popover';
import { PreviewCardRoot, PreviewCardTrigger, PreviewCardContent, type PreviewCardRootProps } from '@vyrnforge/react/preview-card';
import { FileInput } from '@vyrnforge/react/file-input';
import { Link } from '@vyrnforge/react/link';
import { importLine, label, flag, attribute, content, indent, markup, snippet } from './helpers.tsx';

import type { Configuration } from '../../../../../playground-config.mjs';
import type { StudioAdapter } from '../model.ts';
type PreviewProps = ComponentProps<StudioAdapter['Preview']>;
type ColorConfig = Configuration & { color: string; disabled: boolean; swatch: boolean };
type FileConfig = Configuration & { label: string; multiple: boolean; disabled: boolean; accept: string };
type OTPConfig = Configuration & { length: string | number; codeFormat: NonNullable<OTPFieldInputProps['inputMode']>; sample: string; variant: string; layout: string; groups: string; marker: string; disabled: boolean; readOnly: boolean; required: boolean; invalid: boolean; fieldSize: string };
type PasswordConfig = Configuration & { visible: boolean; disabled: boolean; autocomplete: string; readOnly: boolean };
type SearchConfig = Configuration & { query: string; placeholder: string; disabled: boolean; readOnly: boolean; clear: boolean };
type CarouselConfig = Configuration & { count: string | number; index: number };
type AccordionConfig = Configuration & { selected: string; mode: 'single' | 'multiple'; collapsible: boolean; disabled: boolean };
type DisclosureConfig = Configuration & { label: string; message: string; open: boolean; disabled: boolean };
type SplitPanelConfig = Configuration & { min: number; max: number; size: number };
type PopoverConfig = DisclosureConfig & { placement: NonNullable<PopoverRootProps['placement']> };
type PreviewCardConfig = DisclosureConfig & { placement: NonNullable<PreviewCardRootProps['placement']>; delay: number | string };
const otpSlots = (c: Configuration) => c.variant !== 'unstyled' && c.layout !== 'continuous';
const otpGroups = (c: Configuration) => otpSlots(c) && c.layout === 'grouped';
const otpMarker = (c: Configuration) => otpSlots(c) && c.marker === 'dash';
const searchClear = (c: Configuration) => c.clear === true && !c.readOnly;

const fieldFrame: CSSProperties={inlineSize:'100%',minInlineSize:0,maxInlineSize:'24rem'};
const demoColor=(c: ColorConfig)=>/^#[0-9a-f]{6}$/i.test(c.color)?c.color.toLowerCase():'#3366ff';
const fileAttrs=(c: FileConfig)=>[flag('multiple',c.multiple),flag('disabled',c.disabled),c.accept==='any'?'':attribute('accept',c.accept)];
const fileProps=(c: FileConfig)=>({multiple:c.multiple,disabled:c.disabled,...(c.accept==='any'?{}:{accept:c.accept})});
const reportFiles=(report: PreviewProps['report'],callback: string,files: readonly File[])=>report?.(callback,{count:files.length});
const nativeFileSource=(c: FileConfig)=>markup('FileInput',['aria-label="Choose files"',...fileAttrs(c),'style={{ maxInlineSize: "100%" }}']);
const disclosureChildren=(c: DisclosureConfig)=>markup('DisclosureTrigger',[],content(label(c,'Details')))+'\n'+markup('DisclosurePanel',[],content(c.message||'Additional information.'));
const accordionSections=['Overview','Details'];
const accordionValue=(c: AccordionConfig)=>{const values=c.selected.split(',').map(v=>v.trim()).filter(v=>accordionSections.includes(v));return c.mode==='multiple'?[...new Set(values)]:values[0]??'';};
const slideLabels=['First slide','Second slide','Third slide'];
const slideCount=(c: CarouselConfig)=>Number(c.count);
const carouselIndex=(c: CarouselConfig)=>Math.max(0,Math.min(slideCount(c)-1,Number(c.index)));
function carouselNodes(c: CarouselConfig){return slideLabels.slice(0,slideCount(c)).map((v,i)=><CarouselSlide key={v} aria-label={(i+1)+' of '+slideCount(c)}>{v}</CarouselSlide>);}
function PreviewCardStudio({config,report,update}: PreviewProps){
  const c = config as PreviewCardConfig;
  const id=useId();
  return <Flow gap="sm">
    <PreviewCardRoot open={c.open} placement={c.placement} openDelay={Number(c.delay)} closeDelay={150} onOpenChange={v=>{update('open',v);report?.('onOpenChange',{open:v});}}>
      <PreviewCardTrigger><Link href={'#'+id}>{label(c,'Profile')}</Link></PreviewCardTrigger>
      <PreviewCardContent>{c.message||'Profile preview'}</PreviewCardContent>
    </PreviewCardRoot>
    <Text as="p" id={id} variant="body-sm">Profile destination</Text>
  </Flow>;
}
export const additionalFieldSurfacePlaygrounds = {
  'color-picker':{
    studio:true,...resolveStudioConfiguration(colorPickerStudio.configuration),
    Preview({config,update,report}: PreviewProps) {
      const c = config as ColorConfig;
      return <ColorPickerRoot value={demoColor(c)} disabled={c.disabled} style={fieldFrame} onValueChange={v=>{update('color',v);report?.('onValueChange',{value:v});}}>
        <ColorPickerInput aria-label="Choose color" /><ColorPickerTextInput aria-label="Color value" />{c.swatch ? <ColorPickerSwatch /> : null}
      </ColorPickerRoot>;
    },
    source: (configuration: Configuration) => { const c = configuration as ColorConfig; return snippet([importLine('ColorPickerRoot, ColorPickerInput, ColorPickerTextInput'+(c.swatch?', ColorPickerSwatch':''),'color-picker')],markup('ColorPickerRoot',[attribute('defaultValue',demoColor(c)),flag('disabled',c.disabled)],[markup('ColorPickerInput',['aria-label="Choose color"']),markup('ColorPickerTextInput',['aria-label="Color value"']),c.swatch?markup('ColorPickerSwatch',[]):''].filter(Boolean).join('\n'))); },
  },
  'file-uploader':{
    studio:true,compactPresets:true,reportsValueChanges:true,...resolveStudioConfiguration(fileUploaderStudio.configuration),
    Preview({config,report}: PreviewProps) {
      const c = config as FileConfig;
      return <FileUploaderRoot style={fieldFrame} onFilesChange={f=>reportFiles(report,'onFilesChange',f)}>
        <FileUploaderDropzone>{label(c,'Choose or drop files')}</FileUploaderDropzone><FileUploaderInput aria-label="Choose files" {...fileProps(c)} style={{maxInlineSize:'100%'}} /><FileUploaderList />
      </FileUploaderRoot>;
    },
    source: (configuration: Configuration) => { const c = configuration as FileConfig; return snippet([importLine('FileUploaderRoot, FileUploaderDropzone, FileUploaderInput, FileUploaderList','file-uploader')],markup('FileUploaderRoot',[],[markup('FileUploaderDropzone',[],content(label(c,'Choose or drop files'))),markup('FileUploaderInput',['aria-label="Choose files"',...fileAttrs(c),'style={{ maxInlineSize: "100%" }}']),markup('FileUploaderList',[])].join('\n'))); },
  },
  'otp-field':{
    studio:true,compactPresets:true,reportsValueChanges:true,...bindStudioConfiguration(resolveStudioConfiguration(otpFieldStudio.configuration), {
      layout:{available:(c: Configuration)=>c.variant!=='unstyled',hideWhenUnavailable:true},
      groups:{available:otpGroups,hideWhenUnavailable:true},
      marker:{available:otpSlots,hideWhenUnavailable:true},
    }),
    Preview({config,report}: PreviewProps) {
      const c = config as OTPConfig;
      const id=useId();
      const length=Number(c.length),format=c.codeFormat==='text'?'alphanumeric':'numeric';
      const sample=(c.codeFormat==='text'?'A2B4C6D8':'48219375').slice(0,c.sample==='complete'?length:c.sample==='partial'?Math.floor(length/2):0);
      const layout=c.variant==='unstyled'||c.layout==='slots'?undefined:c.layout;
      return <Flow gap="sm" style={fieldFrame}>
        <label htmlFor={id}><Text variant="label-md">Example verification code</Text></label>
        <Text as="p" id={id+'-hint'} variant="body-sm" tone="secondary">{'Enter the '+length+'-character '+format+' code. You can paste it.'}</Text>
        <OTPFieldRoot key={JSON.stringify([c.length,c.codeFormat,c.sample])} length={length} defaultValue={sample} disabled={c.disabled} onValueChange={v=>report?.('onValueChange',{length:v.length,complete:v.length===length})}>
          <OTPFieldInput id={id} aria-describedby={id+'-hint'+(c.invalid?' '+id+'-error':'')} inputMode={c.codeFormat} readOnly={c.readOnly} required={c.required} aria-invalid={c.invalid||undefined}
            data-vf-otp-field-layout={layout} data-vf-otp-field-groups={otpGroups(c)?c.groups:undefined} data-vf-otp-field-marker={otpMarker(c)?'dash':undefined}
            data-vf-editor-variant={c.variant} data-vf-editor-size={c.fieldSize==='inherit'?undefined:c.fieldSize} />
        </OTPFieldRoot>
        {c.invalid ? <Text as="p" id={id+'-error'} variant="body-sm" tone="danger">Enter a valid verification code.</Text> : null}
      </Flow>;
    },
    source: (configuration: Configuration) => {
      const c = configuration as OTPConfig;
      const length=Number(c.length),format=c.codeFormat==='text'?'alphanumeric':'numeric';
      const sample=(c.codeFormat==='text'?'A2B4C6D8':'48219375').slice(0,c.sample==='complete'?length:c.sample==='partial'?Math.floor(length/2):0);
      return snippet([importLine('OTPFieldRoot, OTPFieldInput','otp-field'),importLine('Flow','layout'),importLine('Text','text')],
        markup('Flow',['gap="sm"'],[
          markup('label',['htmlFor="verification-code"'],markup('Text',['variant="label-md"'],'Example verification code')),
          markup('Text',['as="p"','id="verification-code-hint"','variant="body-sm"','tone="secondary"'],'Enter the '+length+'-character '+format+' code. You can paste it.'),
          markup('OTPFieldRoot',['length={'+length+'}',attribute('defaultValue',sample,''),flag('disabled',c.disabled)],markup('OTPFieldInput',['id="verification-code"',attribute('aria-describedby','verification-code-hint'+(c.invalid?' verification-code-error':'')),attribute('inputMode',c.codeFormat,'numeric'),c.variant==='unstyled'?'':attribute('data-vf-otp-field-layout',c.layout,'slots'),otpGroups(c)?attribute('data-vf-otp-field-groups',c.groups,''):'',otpMarker(c)?'data-vf-otp-field-marker="dash"':'',attribute('data-vf-editor-variant',c.variant,'outlined'),attribute('data-vf-editor-size',c.fieldSize,'inherit'),flag('readOnly',c.readOnly),flag('required',c.required),c.invalid?'aria-invalid="true"':''])),
          c.invalid?markup('Text',['as="p"','id="verification-code-error"','variant="body-sm"','tone="danger"'],'Enter a valid verification code.'):''
        ].filter(Boolean).join('\n')));
    },
  },
  'password-field':{
    studio:true,compactPresets:true,reportsValueChanges:true,...resolveStudioConfiguration(passwordFieldStudio.configuration),
    Preview({config,update,report}: PreviewProps) {
      const c = config as PasswordConfig;
      return <PasswordFieldRoot visible={c.visible} disabled={c.disabled} onVisibleChange={v=>{update('visible',v);report?.('onVisibleChange',{visible:v});}} style={fieldFrame}>
        <PasswordFieldInput aria-label="Example password" placeholder="Example only" autoComplete={c.autocomplete} readOnly={c.readOnly} /><PasswordFieldToggle showLabel="Show password" hideLabel="Hide password" />
      </PasswordFieldRoot>;
    },
    source: (configuration: Configuration) => { const c = configuration as PasswordConfig; return snippet([importLine('PasswordFieldRoot, PasswordFieldInput, PasswordFieldToggle','password-field')],markup('PasswordFieldRoot',[flag('defaultVisible',c.visible),flag('disabled',c.disabled)],markup('PasswordFieldInput',['aria-label="Example password"','placeholder="Example only"',attribute('autoComplete',c.autocomplete),flag('readOnly',c.readOnly)])+'\n'+markup('PasswordFieldToggle',['showLabel="Show password"','hideLabel="Hide password"']))); },
  },
  'search-field':{
    studio:true,compactPresets:true,reportsValueChanges:true,...bindStudioConfiguration(resolveStudioConfiguration(searchFieldStudio.configuration), {
      clear:{available:(c: Configuration)=>!c.readOnly,hideWhenUnavailable:true},
    }),
    Preview({config,update,report}: PreviewProps) {
      const c = config as SearchConfig;
      return <SearchFieldRoot aria-label="Project search" value={c.query} style={fieldFrame} onValueChange={v=>{update('query',v);report?.('onValueChange',{length:v.length});}}>
        <SearchFieldInput aria-label="Search projects" placeholder={c.placeholder} disabled={c.disabled} readOnly={c.readOnly} />{searchClear(c) ? <SearchFieldClear aria-label="Clear search" disabled={c.disabled} /> : null}
      </SearchFieldRoot>;
    },
    source: (configuration: Configuration) => { const c = configuration as SearchConfig; return snippet([importLine('SearchFieldRoot, SearchFieldInput'+(searchClear(c)?', SearchFieldClear':''),'search-field')],markup('SearchFieldRoot',[attribute('defaultValue',c.query),'aria-label="Project search"'],markup('SearchFieldInput',['aria-label="Search projects"',attribute('placeholder',c.placeholder),flag('disabled',c.disabled),flag('readOnly',c.readOnly)])+(searchClear(c)?'\n'+markup('SearchFieldClear',['aria-label="Clear search"',flag('disabled',c.disabled)]):''))); },
  },
  carousel:{
    studio:true,canvas:'wide',compactPresets:true,...bindStudioConfiguration(resolveStudioConfiguration(carouselStudio.configuration), {
      index:{maxFor:(c: Configuration)=>Number(c.count)-1},
    }),
    Preview({config,update,report}: PreviewProps) {
      const c = config as CarouselConfig;
      return <CarouselRoot aria-label="Featured items" index={carouselIndex(c)} style={fieldFrame} onIndexChange={v=>{update('index',v);report?.('onIndexChange',{index:v});}}>
        <CarouselViewport>{carouselNodes(c)}</CarouselViewport><CarouselPrevious>Previous</CarouselPrevious><CarouselNext>Next</CarouselNext>
      </CarouselRoot>;
    },
    source: (configuration: Configuration) => { const c = configuration as CarouselConfig; return snippet([importLine('CarouselRoot, CarouselViewport, CarouselSlide, CarouselPrevious, CarouselNext','carousel')],markup('CarouselRoot',['aria-label="Featured items"','defaultIndex={'+carouselIndex(c)+'}'],markup('CarouselViewport',[],slideLabels.slice(0,slideCount(c)).map((v,i)=>markup('CarouselSlide',[attribute('aria-label',(i+1)+' of '+slideCount(c))],v)).join('\n'))+'\n'+markup('CarouselPrevious',[],'Previous')+'\n'+markup('CarouselNext',[],'Next'))); },
  },
  accordion:{
    studio:true,compactPresets:true,reportsValueChanges:true,...bindStudioConfiguration(resolveStudioConfiguration(accordionStudio.configuration), { collapsible: { available: (c: Configuration) => c.mode === 'single', hideWhenUnavailable: true } }),
    Preview({config,update,report}: PreviewProps) {
      const c = config as AccordionConfig;
      return <AccordionRoot type={c.mode} value={accordionValue(c)} collapsible={c.mode==='single'&&c.collapsible} style={fieldFrame} onValueChange={v=>{update('selected',typeof v === 'string' ? v : v.join(', '));report?.('onValueChange',{value:v});}}>
        {accordionSections.map(v=><AccordionItem key={v} value={v} disabled={c.disabled&&v==='Details'}><AccordionHeader level={4}><AccordionTrigger>{v}</AccordionTrigger></AccordionHeader><AccordionPanel>{v+' content.'}</AccordionPanel></AccordionItem>)}
      </AccordionRoot>;
    },
    source: (configuration: Configuration) => { const c = configuration as AccordionConfig; return snippet([importLine('AccordionRoot, AccordionItem, AccordionHeader, AccordionTrigger, AccordionPanel','accordion')],markup('AccordionRoot',[attribute('type',c.mode),'defaultValue={'+JSON.stringify(accordionValue(c))+'}',flag('collapsible',c.mode==='single'&&c.collapsible)],accordionSections.map(v=>markup('AccordionItem',[attribute('value',v),flag('disabled',c.disabled&&v==='Details')],markup('AccordionHeader',['level={4}'],markup('AccordionTrigger',[],v))+'\n'+markup('AccordionPanel',[],v+' content.'))).join('\n'))); },
  },
  disclosure:{
    studio:true,compactPresets:true,reportsValueChanges:true,...resolveStudioConfiguration(disclosureStudio.configuration),
    Preview({config,update,report}: PreviewProps) {
      const c = config as DisclosureConfig;
      return <DisclosureRoot open={c.open} disabled={c.disabled} style={fieldFrame} onOpenChange={v=>{update('open',v);report?.('onOpenChange',{open:v});}}>
        <DisclosureTrigger>{label(c,'Details')}</DisclosureTrigger><DisclosurePanel>{c.message||'Additional information.'}</DisclosurePanel>
      </DisclosureRoot>;
    },
    source: (configuration: Configuration) => { const c = configuration as DisclosureConfig; return snippet([importLine('DisclosureRoot, DisclosureTrigger, DisclosurePanel','disclosure')],markup('DisclosureRoot',[flag('defaultOpen',c.open),flag('disabled',c.disabled)],disclosureChildren(c))); },
  },
  'split-panel':{
    studio:true,canvas:'wide',compactPresets:true,reportsValueChanges:true,...bindStudioConfiguration(resolveStudioConfiguration(splitPanelStudio.configuration), {
      max:{minFor:(c: Configuration)=>Number(c.min)},
      size:{minFor:(c: Configuration)=>Number(c.min),maxFor:(c: Configuration)=>Number(c.max)},
    }),
    Preview({config,update,report}: PreviewProps) {
      const c = config as SplitPanelConfig;
      return <SplitPanelRoot size={c.size} min={c.min} max={c.max} style={{inlineSize:'100%',minInlineSize:0}} onSizeChange={v=>{update('size',v);report?.('onSizeChange',{size:v});}}>
        <SplitPanelPane id="studio-primary-pane">Primary</SplitPanelPane><SplitPanelResizeHandle aria-label="Primary pane" aria-controls="studio-primary-pane" /><SplitPanelPane>Secondary</SplitPanelPane>
      </SplitPanelRoot>;
    },
    source: (configuration: Configuration) => { const c = configuration as SplitPanelConfig; return snippet([importLine('SplitPanelRoot, SplitPanelPane, SplitPanelResizeHandle','split-panel')],markup('SplitPanelRoot',['defaultSize={'+c.size+'}',c.min===10?'':'min={'+c.min+'}',c.max===90?'':'max={'+c.max+'}'],markup('SplitPanelPane',['id="primary-pane"'],'Primary')+'\n'+markup('SplitPanelResizeHandle',['aria-label="Primary pane"','aria-controls="primary-pane"'])+'\n'+markup('SplitPanelPane',[],'Secondary'))); },
  },
  popover:{
    studio:true,compactPresets:true,reportsValueChanges:true,...resolveStudioConfiguration(popoverStudio.configuration),
    Preview({config,update,report}: PreviewProps) {
      const c = config as PopoverConfig;
      return <PopoverRoot open={c.open} placement={c.placement} onOpenChange={v=>{update('open',v);report?.('onOpenChange',{open:v});}}>
        <PopoverTrigger data-vf-button="" data-vf-variant="secondary">{label(c,'Open details')}</PopoverTrigger><PopoverContent aria-label="Details">{c.message||'Additional information.'}</PopoverContent>
      </PopoverRoot>;
    },
    source: (configuration: Configuration) => { const c = configuration as PopoverConfig; return snippet([importLine('PopoverRoot, PopoverTrigger, PopoverContent','popover'), "import '@vyrnforge/react/button';"],markup('PopoverRoot',[attribute('placement',c.placement),flag('defaultOpen',c.open)],markup('PopoverTrigger',['data-vf-button=""','data-vf-variant="secondary"'],content(label(c,'Open details')))+'\n'+markup('PopoverContent',['aria-label="Details"'],content(c.message||'Additional information.')))); },
  },
  'preview-card':{
    studio:true,compactPresets:true,reportsValueChanges:true,...resolveStudioConfiguration(previewCardStudio.configuration),
    Preview:PreviewCardStudio,
    source: (configuration: Configuration) => { const c = configuration as PreviewCardConfig; return snippet([importLine('PreviewCardRoot, PreviewCardTrigger, PreviewCardContent','preview-card'),importLine('Link','link'),importLine('Text','text')],'<>'+'\n'+indent(markup('PreviewCardRoot',[attribute('placement',c.placement),'openDelay={'+c.delay+'}','closeDelay={150}',flag('defaultOpen',c.open)],markup('PreviewCardTrigger',[],markup('Link',['href="#profile"'],content(label(c,'Profile'))))+'\n'+markup('PreviewCardContent',[],content(c.message||'Profile preview'))),2)+'\n  <Text as="p" id="profile">Profile destination</Text>\n</>'); },
  },
  'file-input':{
    studio:true,compactPresets:true,reportsValueChanges:true,...resolveStudioConfiguration(fileInputStudio.configuration),
    Preview({config,report}: PreviewProps) {
      const c = config as FileConfig;
      return <FileInput aria-label="Choose files" {...fileProps(c)} style={{maxInlineSize:'100%'}} onChange={e=>reportFiles(report,'onChange',Array.from(e.currentTarget.files??[]))} />;
    },
    source: (configuration: Configuration) => { const c = configuration as FileConfig; return snippet([importLine('FileInput','file-input')],nativeFileSource(c)); },
  },
  link:{
    studio:true,reportsValueChanges:true,...resolveStudioConfiguration(linkStudio.configuration),
    Preview({config,report}: PreviewProps) {
      const c = config as Configuration;
      return <Flow gap="sm"><Link href="#studio-link-destination" onClick={()=>report?.('onClick',{destination:'local fragment'})}>{label(c,'Read details')}</Link><Text as="p" id="studio-link-destination" variant="body-sm">A local destination.</Text></Flow>;
    },
    source: (configuration: Configuration) => { const c = configuration as Configuration; return snippet([importLine('Link','link'),importLine('Text','text')],'<>'+ '\n'+indent(markup('Link',['href="#details"'],content(label(c,'Read details'))),2)+'\n  <Text as="p" id="details">A local destination.</Text>\n</>'); },
  },
} satisfies Record<string, StudioAdapter>;