import { createElement as h, useId, useState } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Icon } from '@vyrnforge/react/icon';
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
import { OTPFieldRoot, OTPFieldInput } from '@vyrnforge/react/otp-field';
import { PasswordFieldRoot, PasswordFieldInput, PasswordFieldToggle } from '@vyrnforge/react/password-field';
import { SearchFieldRoot, SearchFieldInput, SearchFieldClear } from '@vyrnforge/react/search-field';
import { CarouselRoot, CarouselViewport, CarouselSlide, CarouselPrevious, CarouselNext } from '@vyrnforge/react/carousel';
import { AccordionRoot, AccordionItem, AccordionHeader, AccordionTrigger, AccordionPanel } from '@vyrnforge/react/accordion';
import { DisclosureRoot, DisclosureTrigger, DisclosurePanel } from '@vyrnforge/react/disclosure';
import { SplitPanelRoot, SplitPanelPane, SplitPanelResizeHandle } from '@vyrnforge/react/split-panel';
import { PopoverRoot, PopoverTrigger, PopoverContent } from '@vyrnforge/react/popover';
import { PreviewCardRoot, PreviewCardTrigger, PreviewCardContent } from '@vyrnforge/react/preview-card';
import { FileInput } from '@vyrnforge/react/file-input';
import { Link } from '@vyrnforge/react/link';
import { importLine, label, flag, attribute, content, indent, markup, snippet, iconImports } from './helpers.mjs';

const fieldFrame={inlineSize:'100%',minInlineSize:0,maxInlineSize:'24rem'};
const demoColor=c=>/^#[0-9a-f]{6}$/i.test(c.color)?c.color.toLowerCase():'#3366ff';
const fileAttrs=c=>[flag('multiple',c.multiple),flag('disabled',c.disabled),c.accept==='any'?'':attribute('accept',c.accept)];
const fileProps=c=>({multiple:c.multiple,disabled:c.disabled,accept:c.accept==='any'?undefined:c.accept});
const reportFiles=(report,callback,files)=>report?.(callback,{count:files.length});
const nativeFileSource=c=>markup('FileInput',['aria-label="Choose files"',...fileAttrs(c),'style={{ maxInlineSize: "100%" }}']);
const disclosureChildren=c=>markup('DisclosureTrigger',[],content(label(c,'Details')))+'\n'+markup('DisclosurePanel',[],content(c.message||'Additional information.'));
const accordionSections=['Overview','Details'];
const accordionValue=c=>{const values=c.selected.split(',').map(v=>v.trim()).filter(v=>accordionSections.includes(v));return c.mode==='multiple'?[...new Set(values)]:values[0]??'';};
const slideLabels=['First slide','Second slide','Third slide'];
const slideCount=c=>Number(c.count);
const carouselIndex=c=>Math.max(0,Math.min(slideCount(c)-1,Number(c.index)));
function carouselNodes(c){return slideLabels.slice(0,slideCount(c)).map((v,i)=>h(CarouselSlide,{key:v,'aria-label':(i+1)+' of '+slideCount(c)},v));}
function PreviewCardStudio({config:c,report,update}){
  const id=useId();
  return h(Flow,{gap:'sm'},h(PreviewCardRoot,{open:c.open,placement:c.placement,openDelay:Number(c.delay),closeDelay:150,onOpenChange:v=>{update('open',v);report?.('onOpenChange',{open:v});}},h(PreviewCardTrigger,null,h(Link,{href:'#'+id},label(c,'Profile'))),h(PreviewCardContent,null,c.message||'Profile preview')),h(Text,{as:'p',id,variant:'body-sm'},'Profile destination'));
}
export const remainingGuidePlaygrounds = {
  'color-picker':{
    studio:true,...resolveStudioConfiguration(colorPickerStudio.configuration),
    Preview:({config:c,update,report})=>h(ColorPickerRoot,{value:demoColor(c),disabled:c.disabled,style:fieldFrame,onValueChange:v=>{update('color',v);report?.('onValueChange',{value:v});}},h(ColorPickerInput,{'aria-label':'Choose color'}),h(ColorPickerTextInput,{'aria-label':'Color value'}),c.swatch?h(ColorPickerSwatch):null),
    source:c=>snippet([importLine('ColorPickerRoot, ColorPickerInput, ColorPickerTextInput'+(c.swatch?', ColorPickerSwatch':''),'color-picker')],markup('ColorPickerRoot',[attribute('defaultValue',demoColor(c)),flag('disabled',c.disabled)],[markup('ColorPickerInput',['aria-label="Choose color"']),markup('ColorPickerTextInput',['aria-label="Color value"']),c.swatch?markup('ColorPickerSwatch',[]):''].filter(Boolean).join('\n'))),
  },
  'file-uploader':{
    studio:true,compactPresets:true,reportsValueChanges:true,...resolveStudioConfiguration(fileUploaderStudio.configuration),
    Preview:({config:c,report})=>h(FileUploaderRoot,{style:fieldFrame,onFilesChange:f=>reportFiles(report,'onFilesChange',f)},h(FileUploaderDropzone,null,label(c,'Choose or drop files')),h(FileUploaderInput,{'aria-label':'Choose files',...fileProps(c),style:{maxInlineSize:'100%'}}),h(FileUploaderList)),
    source:c=>snippet([importLine('FileUploaderRoot, FileUploaderDropzone, FileUploaderInput, FileUploaderList','file-uploader')],markup('FileUploaderRoot',[],[markup('FileUploaderDropzone',[],content(label(c,'Choose or drop files'))),markup('FileUploaderInput',['aria-label="Choose files"',...fileAttrs(c),'style={{ maxInlineSize: "100%" }}']),markup('FileUploaderList',[])].join('\n'))),
  },
  'otp-field':{
    studio:true,compactPresets:true,reportsValueChanges:true,...bindStudioConfiguration(resolveStudioConfiguration(otpFieldStudio.configuration), {
      layout:{available:c=>c.variant!=='unstyled',hideWhenUnavailable:true},
      groups:{available:otpGroups,hideWhenUnavailable:true},
      marker:{available:otpSlots,hideWhenUnavailable:true},
    }),
    Preview:function OTPPreview({config:c,report}){
      const id=useId();
      const length=Number(c.length),format=c.codeFormat==='text'?'alphanumeric':'numeric';
      const sample=(c.codeFormat==='text'?'A2B4C6D8':'48219375').slice(0,c.sample==='complete'?length:c.sample==='partial'?Math.floor(length/2):0);
      const layout=c.variant==='unstyled'||c.layout==='slots'?undefined:c.layout;
      return h(Flow,{gap:'sm',style:fieldFrame},
        h('label',{htmlFor:id},h(Text,{variant:'label-md'},'Example verification code')),
        h(Text,{as:'p',id:id+'-hint',variant:'body-sm',tone:'secondary'},'Enter the '+length+'-character '+format+' code. You can paste it.'),
        h(OTPFieldRoot,{key:JSON.stringify([c.length,c.codeFormat,c.sample]),length,defaultValue:sample,disabled:c.disabled,onValueChange:v=>report?.('onValueChange',{length:v.length,complete:v.length===length})},
          h(OTPFieldInput,{id,'aria-describedby':id+'-hint'+(c.invalid?' '+id+'-error':''),inputMode:c.codeFormat,readOnly:c.readOnly,required:c.required,'aria-invalid':c.invalid||undefined,'data-vf-otp-field-layout':layout,'data-vf-otp-field-groups':otpGroups(c)?c.groups:undefined,'data-vf-otp-field-marker':otpMarker(c)?'dash':undefined,'data-vf-editor-variant':c.variant,'data-vf-editor-size':c.fieldSize==='inherit'?undefined:c.fieldSize})),
        c.invalid?h(Text,{as:'p',id:id+'-error',variant:'body-sm',tone:'danger'},'Enter a valid verification code.'):null);
    },
    source:c=>{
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
    Preview:({config:c,update,report})=>h(PasswordFieldRoot,{visible:c.visible,disabled:c.disabled,onVisibleChange:v=>{update('visible',v);report?.('onVisibleChange',{visible:v});},style:fieldFrame},h(PasswordFieldInput,{'aria-label':'Example password',placeholder:'Example only',autoComplete:c.autocomplete,readOnly:c.readOnly}),h(PasswordFieldToggle,{showLabel:'Show password',hideLabel:'Hide password'})),
    source:c=>snippet([importLine('PasswordFieldRoot, PasswordFieldInput, PasswordFieldToggle','password-field')],markup('PasswordFieldRoot',[flag('defaultVisible',c.visible),flag('disabled',c.disabled)],markup('PasswordFieldInput',['aria-label="Example password"','placeholder="Example only"',attribute('autoComplete',c.autocomplete),flag('readOnly',c.readOnly)])+'\n'+markup('PasswordFieldToggle',['showLabel="Show password"','hideLabel="Hide password"']))),
  },
  'search-field':{
    studio:true,compactPresets:true,reportsValueChanges:true,...bindStudioConfiguration(resolveStudioConfiguration(searchFieldStudio.configuration), {
      clear:{available:c=>!c.readOnly,hideWhenUnavailable:true},
    }),
    Preview:({config:c,update,report})=>h(SearchFieldRoot,{'aria-label':'Project search',value:c.query,style:fieldFrame,onValueChange:v=>{update('query',v);report?.('onValueChange',{length:v.length});}},h(SearchFieldInput,{'aria-label':'Search projects',placeholder:c.placeholder,disabled:c.disabled,readOnly:c.readOnly}),searchClear(c)?h(SearchFieldClear,{'aria-label':'Clear search',disabled:c.disabled}):null),
    source:c=>snippet([importLine('SearchFieldRoot, SearchFieldInput'+(searchClear(c)?', SearchFieldClear':''),'search-field')],markup('SearchFieldRoot',[attribute('defaultValue',c.query),'aria-label="Project search"'],markup('SearchFieldInput',['aria-label="Search projects"',attribute('placeholder',c.placeholder),flag('disabled',c.disabled),flag('readOnly',c.readOnly)])+(searchClear(c)?'\n'+markup('SearchFieldClear',['aria-label="Clear search"',flag('disabled',c.disabled)]):''))),
  },
  carousel:{
    studio:true,canvas:'wide',compactPresets:true,...bindStudioConfiguration(resolveStudioConfiguration(carouselStudio.configuration), {
      index:{maxFor:c=>slideCount(c)-1},
    }),
    Preview:({config:c,update,report})=>h(CarouselRoot,{'aria-label':'Featured items',index:carouselIndex(c),style:fieldFrame,onIndexChange:v=>{update('index',v);report?.('onIndexChange',{index:v});}},h(CarouselViewport,null,...carouselNodes(c)),h(CarouselPrevious,null,'Previous'),h(CarouselNext,null,'Next')),
    source:c=>snippet([importLine('CarouselRoot, CarouselViewport, CarouselSlide, CarouselPrevious, CarouselNext','carousel')],markup('CarouselRoot',['aria-label="Featured items"','defaultIndex={'+carouselIndex(c)+'}'],markup('CarouselViewport',[],slideLabels.slice(0,slideCount(c)).map((v,i)=>markup('CarouselSlide',[attribute('aria-label',(i+1)+' of '+slideCount(c))],v)).join('\n'))+'\n'+markup('CarouselPrevious',[],'Previous')+'\n'+markup('CarouselNext',[],'Next'))),
  },
  accordion:{
    studio:true,compactPresets:true,reportsValueChanges:true,...bindStudioConfiguration(resolveStudioConfiguration(accordionStudio.configuration), { collapsible: { available: c => c.mode === 'single', hideWhenUnavailable: true } }),
    Preview:({config:c,update,report})=>h(AccordionRoot,{type:c.mode,value:accordionValue(c),collapsible:c.mode==='single'&&c.collapsible,style:fieldFrame,onValueChange:v=>{update('selected',Array.isArray(v)?v.join(', '):v);report?.('onValueChange',{value:v});}},...accordionSections.map(v=>h(AccordionItem,{key:v,value:v,disabled:c.disabled&&v==='Details'},h(AccordionHeader,{level:4},h(AccordionTrigger,null,v)),h(AccordionPanel,null,v+' content.')))),
    source:c=>snippet([importLine('AccordionRoot, AccordionItem, AccordionHeader, AccordionTrigger, AccordionPanel','accordion')],markup('AccordionRoot',[attribute('type',c.mode),'defaultValue={'+JSON.stringify(accordionValue(c))+'}',flag('collapsible',c.mode==='single'&&c.collapsible)],accordionSections.map(v=>markup('AccordionItem',[attribute('value',v),flag('disabled',c.disabled&&v==='Details')],markup('AccordionHeader',['level={4}'],markup('AccordionTrigger',[],v))+'\n'+markup('AccordionPanel',[],v+' content.'))).join('\n'))),
  },
  disclosure:{
    studio:true,compactPresets:true,reportsValueChanges:true,...resolveStudioConfiguration(disclosureStudio.configuration),
    Preview:({config:c,update,report})=>h(DisclosureRoot,{open:c.open,disabled:c.disabled,style:fieldFrame,onOpenChange:v=>{update('open',v);report?.('onOpenChange',{open:v});}},h(DisclosureTrigger,null,label(c,'Details')),h(DisclosurePanel,null,c.message||'Additional information.')),
    source:c=>snippet([importLine('DisclosureRoot, DisclosureTrigger, DisclosurePanel','disclosure')],markup('DisclosureRoot',[flag('defaultOpen',c.open),flag('disabled',c.disabled)],disclosureChildren(c))),
  },
  'split-panel':{
    studio:true,canvas:'wide',compactPresets:true,reportsValueChanges:true,...bindStudioConfiguration(resolveStudioConfiguration(splitPanelStudio.configuration), {
      max:{minFor:c=>Number(c.min)},
      size:{minFor:c=>Number(c.min),maxFor:c=>Number(c.max)},
    }),
    Preview:({config:c,update,report})=>h(SplitPanelRoot,{size:c.size,min:c.min,max:c.max,style:{inlineSize:'100%',minInlineSize:0},onSizeChange:v=>{update('size',v);report?.('onSizeChange',{size:v});}},h(SplitPanelPane,{id:'studio-primary-pane'},'Primary'),h(SplitPanelResizeHandle,{'aria-label':'Primary pane','aria-controls':'studio-primary-pane'}),h(SplitPanelPane,null,'Secondary')),
    source:c=>snippet([importLine('SplitPanelRoot, SplitPanelPane, SplitPanelResizeHandle','split-panel')],markup('SplitPanelRoot',['defaultSize={'+c.size+'}',c.min===10?'':'min={'+c.min+'}',c.max===90?'':'max={'+c.max+'}'],markup('SplitPanelPane',['id="primary-pane"'],'Primary')+'\n'+markup('SplitPanelResizeHandle',['aria-label="Primary pane"','aria-controls="primary-pane"'])+'\n'+markup('SplitPanelPane',[],'Secondary'))),
  },
  popover:{
    studio:true,compactPresets:true,reportsValueChanges:true,...resolveStudioConfiguration(popoverStudio.configuration),
    Preview:({config:c,update,report})=>h(PopoverRoot,{open:c.open,placement:c.placement,onOpenChange:v=>{update('open',v);report?.('onOpenChange',{open:v});}},h(PopoverTrigger,{'data-vf-button':'','data-vf-variant':'secondary'},label(c,'Open details')),h(PopoverContent,{'aria-label':'Details'},c.message||'Additional information.')),
    source:c=>snippet([importLine('PopoverRoot, PopoverTrigger, PopoverContent','popover'), "import '@vyrnforge/react/button';"],markup('PopoverRoot',[attribute('placement',c.placement),flag('defaultOpen',c.open)],markup('PopoverTrigger',['data-vf-button=""','data-vf-variant="secondary"'],content(label(c,'Open details')))+'\n'+markup('PopoverContent',['aria-label="Details"'],content(c.message||'Additional information.')))),
  },
  'preview-card':{
    studio:true,compactPresets:true,reportsValueChanges:true,...resolveStudioConfiguration(previewCardStudio.configuration),
    Preview:PreviewCardStudio,
    source:c=>snippet([importLine('PreviewCardRoot, PreviewCardTrigger, PreviewCardContent','preview-card'),importLine('Link','link')],'<>'+'\n'+indent(markup('PreviewCardRoot',[attribute('placement',c.placement),'openDelay={'+c.delay+'}','closeDelay={150}',flag('defaultOpen',c.open)],markup('PreviewCardTrigger',[],markup('Link',['href="#profile"'],content(label(c,'Profile'))))+'\n'+markup('PreviewCardContent',[],content(c.message||'Profile preview'))),2)+'\n  <p id="profile">Profile destination</p>\n</>'),
  },
  'file-input':{
    studio:true,compactPresets:true,reportsValueChanges:true,...resolveStudioConfiguration(fileInputStudio.configuration),
    Preview:({config:c,report})=>h(FileInput,{'aria-label':'Choose files',...fileProps(c),style:{maxInlineSize:'100%'},onChange:e=>reportFiles(report,'onChange',Array.from(e.currentTarget.files??[]))}),
    source:c=>snippet([importLine('FileInput','file-input')],nativeFileSource(c)),
  },
  link:{
    studio:true,reportsValueChanges:true,...resolveStudioConfiguration(linkStudio.configuration),
    Preview:({config:c,report})=>h(Flow,{gap:'sm'},h(Link,{href:'#studio-link-destination',onClick:()=>report?.('onClick',{destination:'local fragment'})},label(c,'Read details')),h(Text,{as:'p',id:'studio-link-destination',variant:'body-sm'},'A local destination.')),
    source:c=>snippet([importLine('Link','link')],'<>'+ '\n'+indent(markup('Link',['href="#details"'],content(label(c,'Read details'))),2)+'\n  <p id="details">A local destination.</p>\n</>'),
  },
};
