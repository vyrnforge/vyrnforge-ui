import { typographyRoles } from '@vyrnforge/core/typography';
import { propertyContractProfile } from './property-contracts.mjs';

// Portable, documentation-only inspector metadata. Profiles express only
// genuinely common fields; executable constraints stay in preview recipes.
// Bounded semantic presentation hints. Values are portable; artwork is renderer-owned.
const sizePresentation = {
  xs:{name:'Extra small (xs)',short:'XS',caption:'Extra small',help:'Extra small (xs)'},
  xl:{name:'Extra large (xl)',short:'XL',caption:'Extra large',help:'Extra large (xl)'},
  sm:{name:'Small (sm)',short:'S',caption:'Small',help:'Small (sm)'},
  md:{name:'Medium (md)',short:'M',caption:'Medium',help:'Medium (md)'},
  lg:{name:'Large (lg)',short:'L',caption:'Large',help:'Large (lg)'},
  inherit:{name:'Default',short:'Auto',caption:'Default',help:'Default (inherits sizing from context where supported)'},
  default:{name:'Default',short:'Default',caption:'Default',help:'Default (component-defined size)'},
};
const controlSizes = ['sm','md','lg'];
/** @param {string} value */
export function studioSizePresentation(value) {
  return Object.hasOwn(sizePresentation,value) ? {...sizePresentation[value]} : undefined;
}
const orientations = ['horizontal','vertical'];
const logicalCorners = ['top-start','top-end','bottom-start','bottom-end'];
const semanticTones = ['neutral','accent','danger','success','warning','info'];
const filledOutlined = ['filled','outlined'];
const mediaRatios = [{value:'natural',label:'Original'},{value:'1 / 1',label:'Square (1:1)'},{value:'16 / 9',label:'Landscape (16:9)'},{value:'3 / 4',label:'Portrait (3:4)'}];
const mediaFits = [{value:'cover',label:'Cover'},{value:'contain',label:'Contain'},{value:'fill',label:'Stretch'}];
const mediaPositions = ['left','center','right'].map(value=>({value,label:value[0].toUpperCase()+value.slice(1)}));
// Core owns role membership and ordering. Studio supplies only the display labels.
const roleSizes = new Map([['xs', 'extra small'], ['sm', 'small'], ['md', 'medium'], ['lg', 'large']]);
const typographyRoleOptions = typographyRoles.map(value => {
  const [family = '', size] = value.split('-');
  const title = family.charAt(0).toUpperCase() + family.slice(1);
  return { value, label: size ? title + ' ' + (roleSizes.get(size) ?? size) : title };
});
const visualChoices = {
  'action-variant': ['primary','secondary','ghost','solid','soft','outline','text'],
  'indicator-content': ['count','text','dot'],
  'pill-variant': filledOutlined,
  'leading-adornment': ['none','icon','avatar'],
  'control-size': Object.keys(sizePresentation),
  shape: ['rounded','round','square'],
  tone: semanticTones,
  placement: ['inline',...logicalCorners],
  artwork: ['none','icon','icon only'],
  'action-presentation': ['button','fab'],
  'typography-role': ['default',...typographyRoleOptions.map(option=>option.value)],
  'text-tone': ['text','muted','accent','danger'],
  'avatar-content': ['letter','icon','image'],
  'avatar-shape': ['rounded','square'],
  'avatar-spacing': ['overlap','none','sm','md','lg'],
  'image-ratio': mediaRatios.map(option=>option.value),
  'image-fit': mediaFits.map(option=>option.value),
  'image-position': mediaPositions.map(option=>option.value),
};
const choice = (key, label, value, options) => ({kind:'choice',key,label,default:value,options:options.map(option=>({value:option,label:option}))});
const boolean = (key,label) => ({kind:'boolean',key,label,default:false});
const sizeField = {...choice('size','Size','md',controlSizes),visual:'control-size'};
const inheritedSizeField = {...sizeField,default:'inherit',options:[{value:'inherit',label:'Default'},...sizeField.options]};
const toneOptions = semanticTones.map(value=>({value,label:value[0].toUpperCase()+value.slice(1)}));
const toneField = {kind:'choice',key:'tone',label:'Color',default:'neutral',options:toneOptions,visual:'tone'};
const surfaceField = {kind:'choice',key:'variant',label:'Appearance',default:'filled',options:filledOutlined.map(value=>({value,label:value[0].toUpperCase()+value.slice(1)}))};
const labelPlacement = choice('labelPlacement','Label placement','outside',['outside','floating']);
const actionArtwork = {...choice('artwork','Artwork','none',visualChoices.artwork),visual:'artwork'};
const actionVariant = {...choice('variant','Variant','primary',['primary','secondary','ghost']),visual:'action-variant'};
const controlledUsage = boolean('controlled','Controlled usage');
const leadingIcons = boolean('artwork','Leading icons');
const mediaSourceOptions = [{value:'sample',label:'Sample'},{value:'broken',label:'Unavailable'},{value:'custom',label:'Custom URL'}];
const mediaSource = {kind:'choice',key:'sourceMode',label:'Image source',default:'sample',editor:'select',options:mediaSourceOptions};
// One bounded specimen vocabulary, with owner-specific defaults and subsets.
const fixedRowCounts = ['1','2','3','5'];
const minimumRowCounts = ['1','2','3'];
const maximumRowCounts = ['4','6','8'];
const rowField = (key, defaultValue, options) => choice(key, {rows:'Rows',minRows:'Minimum rows',maxRows:'Maximum rows'}[key],defaultValue,options);
const rangeStepValues = ['1','5','10','25'];
const feedbackSeverityValues = ['informational','success','warning','error','critical'];
const typographyRole = {kind:'choice',key:'variant',label:'Text style',default:'body-md',options:typographyRoleOptions,visual:'typography-role',description:'Choose the visual typography role without changing HTML semantics.'};
const textToneOptions = [{"value":"text","label":"Normal"},{"value":"muted","label":"Muted"},{"value":"accent","label":"Accent"},{"value":"danger","label":"Danger"}];
const textTone = {kind:'choice',key:'tone',label:'Tone',default:'text',options:textToneOptions,visual:'text-tone'};
const profiles = {
  // Text has a theme default and contextual foreground roles. Icon keeps its
  // existing compact artwork subset; the same shared choice editor is reused.
  'readable-text-tone': {kind:'choice',key:'tone',label:'Tone',default:'inherit',editor:'select',options:[
    {value:'inherit',label:'Default'},...textToneOptions,{value:'subtle',label:'Subtle'},{value:'onAccent',label:'On accent'},
  ],description:'Default uses the theme text color. On accent previews the foreground against an accent surface.'},
  'artwork-text-tone': {...textTone,default:'accent'},
  'native-action-type': {kind:'choice',key:'nativeType',label:'Native type',default:'button',options:[{value:'button',label:'Button'},{value:'submit',label:'Submit'},{value:'reset',label:'Reset'}]},
  'trailing-action': boolean('trailing','Trailing icon'),
  'typography-role': typographyRole,
  'typography-role-optional': {...typographyRole,default:'default',options:[{value:'default',label:'Component default'},...typographyRoleOptions]},
  'feedback-severity': choice('severity','Severity','warning',feedbackSeverityValues),
  'status-severity': choice('severity','Severity','success',['neutral',...feedbackSeverityValues]),
  'range-minimum': {kind:'number',key:'min',label:'Minimum',default:0,min:-100,max:100},
  'range-maximum': {kind:'number',key:'max',label:'Maximum',default:100,min:-99,max:200},
  'slider-step': choice('step','Step','1',['any',...rangeStepValues.filter(value=>value!=='10')]),
  'interval-step': choice('step','Step','5',rangeStepValues.filter(value=>value!=='25')),
  'image-position': {"kind":"choice","key":"objectPosition","label":"Image position","default":"center","visual":"image-position","description":"Physical CSS object-position; meaningful when the image is cropped.",options:mediaPositions},
  'image-fit': {"kind":"choice","key":"objectFit","label":"Image fit","default":"cover","visual":"image-fit","description":"Native CSS object-fit applied to the selected aspect ratio.",options:mediaFits},
  'image-ratio': {"kind":"choice","key":"aspectRatio","label":"Aspect ratio","default":"natural","visual":"image-ratio",options:mediaRatios},
  'image-source': {...mediaSource,options:mediaSourceOptions.filter(option=>option.value!=='broken')},
  'image-source-with-failure': mediaSource,
  'image-src': {kind:'text',key:'src',label:'Image URL',default:'',description:'Enter an image URL you control. An empty URL uses the sample.'},
  'image-srcset': {kind:'text',key:'srcSet',label:'Responsive sources (srcset)',default:'',description:'Native source candidates with width or pixel-density descriptors.'},
  'image-sizes': {kind:'text',key:'sizes',label:'Responsive sizes',default:'',description:'Native sizes describing the rendered width for width-descriptor candidates.'},
  'image-loading': choice('loading','Loading','eager',['eager','lazy']),
  'image-decoding': choice('decoding','Decoding','auto',['auto','sync','async']),

  'field-placeholder': {kind:'text',key:'placeholder',label:'Placeholder',default:''},
  'field-prefix': {kind:'text',key:'prefix',label:'Prefix',default:''},
  'field-suffix': {kind:'text',key:'suffix',label:'Suffix',default:''},
  'member-action-label': {kind:'text',key:'label',label:'Label',default:'New action'},
  'selected': boolean('selected','Selected'),
  'leading-icons': leadingIcons,
  'field-label-outside': labelPlacement,
  'field-label-floating': {...labelPlacement,default:'floating'},
  'field-type': choice('type','Type','text',['text','email','url','tel','search','password','number']),
  'field-leading-icon': boolean('leadingIcon','Leading icon'),
  'field-error': {kind:'text',key:'error',label:'Error message',default:''},
  'field-helper': {kind:'text',key:'description',label:'Helper text',default:''},
  clearable: boolean('clearable','Clearable'),
  'collection-rich': boolean('rich','Rich options'),
  'collection-grouped': boolean('grouped','Group options'),
  'collection-popup-min-width': choice('popupMinWidth','Minimum popup width','inherit',['inherit','240px','320px']),
  'collection-popup-max-width': choice('maxPopupWidth','Maximum popup width','inherit',['inherit','320px','480px','640px']),
  'collection-popup-max-height': choice('maxPopupHeight','Maximum popup height','inherit',['inherit','160px','240px','320px']),
  'collection-popup-width': choice('popupWidth','Popup width','trigger',['trigger','content']),
  'collection-popup-placement': choice('placement','Placement','bottom-start',[...logicalCorners.slice(2),...logicalCorners.slice(0,2)]),
  'action-artwork': actionArtwork,
  'group-action-variant': {...actionVariant,label:'Button variant',default:'secondary'},
  'fab-size': { ...sizeField, key: 'fabSize' },
  'fab-variant': {...actionVariant,key:'fabVariant',label:'FAB variant',options:actionVariant.options.filter(option=>option.value!=='ghost')},
  'control-loading': boolean('loading','Loading'),
  'tooltip-size': {...sizeField,key:'tooltipSize',label:'Tooltip size',default:'sm'},
  'control-size-default': {...sizeField,default:'default',options:[{value:'default',label:'Default'},...sizeField.options]},
  'control-orientation-horizontal': choice('orientation','Orientation','horizontal',orientations),
  'control-orientation-vertical': choice('orientation','Orientation','vertical',[...orientations].reverse()),
  'group-orientation': {...choice('orientation','Orientation','horizontal',orientations),options:orientations.map(value=>({value,label:value[0].toUpperCase()+value.slice(1)}))},
  'fab-placement': {...choice('placement','Placement','inline',visualChoices.placement),visual:'placement'},
  'indicator-placement': {...choice('placement','Placement','top-end',logicalCorners),options:logicalCorners.map(value=>({value,label:value[0].toUpperCase()+value.slice(1).replace('-',' ')})),visual:'placement'},
  'surface-variant': {...surfaceField,label:'Variant',options:surfaceField.options.map(option=>({...option,label:option.value}))},
  'open-state': boolean('open','Open'),
  'controlled-usage': controlledUsage,
  'controlled-source': {...controlledUsage,label:'Controlled usage source'},
  'field-autosize': boolean('autosize','Autosize'),
  'textarea-fixed-rows': rowField('rows','3',fixedRowCounts.slice(1)),
  'textarea-fixed-rows-compact': rowField('rows','3',fixedRowCounts),
  'textarea-min-rows-two': rowField('minRows','2',minimumRowCounts),
  'textarea-min-rows-one': rowField('minRows','1',minimumRowCounts),
  'textarea-max-rows-eight': rowField('maxRows','8',maximumRowCounts),
  'textarea-max-rows-six': rowField('maxRows','6',maximumRowCounts),
  'field-resize': choice('resize','Resize','native',['native','none','vertical','horizontal','both']),
  'control-size': sizeField,
  'control-size-inherit': inheritedSizeField,
  'semantic-tone': toneField,
  'switch-color': {...toneField,key:'color',default:'accent',options:['accent','success','warning','info','danger'].map(value=>({...toneOptions.find(option=>option.value===value),label:value}))},
  'indicator-tone': {...toneField,options:toneOptions.filter(option=>['neutral','accent','danger'].includes(option.value))},
  'member-tone-inherit': {kind:'choice',key:'tone',label:'Color override',default:'inherit',options:[{value:'inherit',label:'Group default'},...toneOptions]},
  'filled-outlined': surfaceField,
  'wrap-label': boolean('wrap','Wrap label'),
  disabled: boolean('disabled','Disabled'),
  required: boolean('required','Required'),
  invalid: boolean('invalid','Invalid'),
  'framework-option-disabled-example': boolean('disableOption','Disable Vue'),
  'framework-selection-example': {"kind":"text","key":"selected","label":"Selected values","default":"React"},
  'collection-label': {kind:'text',key:'label',label:'Label',default:'Country'},
  'collection-placeholder': {kind:'text',key:'placeholder',label:'Placeholder',default:'Choose a country'},
  'collection-initial': {kind:'choice',key:'initial',label:'Initial value',default:'',options:[{value:'',label:'Unselected'},{value:'id',label:'Indonesia'},{value:'sg',label:'Singapore'},{value:'my',label:'Malaysia'}]},
  'field-size-inherit': {...inheritedSizeField,key:'fieldSize',label:'Field size'},
  'field-variant': choice('variant','Variant','outlined',['outlined','filled','underlined']),
  'field-full-width': boolean('fullWidth','Full width'),
  'modal-title': {kind:'text',key:'title',label:'Title',default:'Details'},
  'modal-message': {kind:'text',key:'message',label:'Description',default:'Review this information before continuing.'},
  'modal-header': {...boolean('header','Header'),default:true},
  'modal-footer': {...boolean('footer','Footer'),default:true},
  'modal-dividers': boolean('dividers','Section dividers'),
  'modal-long-content': boolean('longContent','Long content'),
  'modal-backdrop-dismiss': boolean('backdropDismiss','Backdrop dismissal'),
  'modal-initial-focus': { ...choice('initialFocus','Initial focus','auto',['auto','content']), description:'Auto uses native focus; content focuses an authored body target.' },
  'modal-dismiss-request': { ...boolean('preventIncidentalDismissal','Prevent incidental dismissal'), description:'Reject Escape and backdrop requests via the consumer callback; Close remains available.' },
  'field-initial-text': {kind:'text',key:'initial',label:'Initial value',default:''},
  'native-field-appearance': choice('variant','Appearance','outlined',['outlined','filled','underlined','unstyled']),
  'field-text-align': choice('textAlign','Text alignment','start',['start','center','end']),
  'field-read-only': boolean('readOnly','Read-only'),
  'command-artwork': {...leadingIcons,default:true},
  'command-descriptions': boolean('descriptions','Descriptions'),
  'command-shortcuts': boolean('shortcuts','Shortcut labels'),
  'command-separator': {...boolean('separator','Separator'),default:true},
  'command-danger': boolean('danger','Destructive example'),
  'command-disabled-archive': boolean('disabledArchive','Disable Archive'),
  'file-multiple': boolean('multiple','Multiple files'),
  'file-accept': choice('accept','File hint','any',['any','.txt','image/*']),
  'anchored-placement': choice('placement','Placement','bottom-start',['bottom-start','bottom-end','top-start','top-end','left','right']),
};
export function studioFieldProfileNames() { return Object.keys(profiles); }
export function studioField(profile) {
  if (!Object.hasOwn(profiles,profile)) throw new Error('Unknown Studio field profile: ' + profile);
  const field = profiles[profile];
  return { ...field, ...(field.options ? {options:field.options.map(option=>({...option}))} : {}) };
}
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const object = value => value && typeof value === 'object' && !Array.isArray(value);
function validValue(field,value) {
  if (field.kind === 'collection') {
    if (!Array.isArray(value) || value.length < field.minItems || value.length > field.maxItems) return false;
    const ids = new Set();
    for (const item of value) {
      if (!object(item) || Object.keys(item).some(key=>!['id','values'].includes(key)) ||
          typeof item.id !== 'string' || !/^[a-z][a-z0-9-]{0,63}$/.test(item.id) || ids.has(item.id) || !object(item.values) ||
          Object.keys(item.values).length !== field.itemFields.length ||
          !field.itemFields.every(entry=>Object.hasOwn(item.values,entry.key) && validValue(entry,item.values[entry.key]))) return false;
      ids.add(item.id);
    }
    return true;
  }
  if (field.kind === 'choice') return field.options.some(option=>option.value===value);
  if (field.kind === 'text') return typeof value === 'string';
  if (field.kind === 'boolean') return typeof value === 'boolean';
  return typeof value === 'number' && Number.isFinite(value) && value >= (field.min??-Infinity) && value <= (field.max??Infinity);
}
// Presentation and help may vary; keys, defaults, options and semantics do not.
function expandStudioField(entry) {
  if (!object(entry)) throw new Error('Invalid Studio field');
  const contract = Object.hasOwn(entry,'contract');
  if (!contract && !Object.hasOwn(entry,'profile')) return entry;
  const referenceKey = contract ? 'contract' : 'profile';
  if (Object.keys(entry).some(key=>![referenceKey,'description','visual'].includes(key)) ||
      (entry.description!==undefined && !nonempty(entry.description))) throw new Error('Unexpected Studio profile override');
  const profile = contract ? propertyContractProfile(entry.contract) : entry.profile;
  return {...studioField(profile), ...(entry.description===undefined ? {} : {description:entry.description}),
    ...(entry.visual===undefined ? {} : {visual:entry.visual})};
}
// A contract may grow before a glyph exists. Only choices derived from
// a product contract can take this fallback. Hand-authored visuals stay strict.
export function familyChoice(editor, options) {
  const field = { ...editor, options };
  if (Object.hasOwn(visualChoices, field.visual) &&
      options.some(option => !visualChoices[field.visual].includes(option.value))) {
    delete field.visual;
    field.editor = 'select';
  }
  return field;
}

// Keep authored contract references for the API inspector. The existing
// resolver validates both grouped recipes and the older flat representation.
export function prepareStudioConfiguration(definition, familyFields = {}) {
  function field(entry) {
    if (!object(entry) || !Object.hasOwn(entry, 'familyField')) return entry;
    const { familyField, description, ...extra } = entry;
    if (!nonempty(familyField) || !Object.hasOwn(familyFields, familyField) ||
        Object.keys(extra).length || (description !== undefined && !nonempty(description))) {
      throw new Error('Invalid Studio family field: ' + familyField);
    }
    return { ...familyFields[familyField], ...(description && { description }) };
  }

  if (!object(definition) || !Array.isArray(definition.sections)) throw new Error('Invalid Studio configuration');
  if (Object.hasOwn(definition, 'fields')) {
    if (!Array.isArray(definition.fields)) throw new Error('Invalid Studio fields');
    return { ...definition, fields: definition.fields.map(field) };
  }

  const fields = [];
  const sections = definition.sections.map(section => {
    if (!object(section) || !Array.isArray(section.fields) ||
        Object.keys(section).some(key => !['label', 'fields'].includes(key))) {
      throw new Error('Invalid grouped Studio section');
    }
    const entries = section.fields.map(field);
    fields.push(...entries);
    return { label: section.label, keys: entries.map(entry => expandStudioField(entry).key) };
  });
  return { presets: [], ...definition, fields, sections };
}

export function resolveStudioConfiguration(definition) {
  if (!object(definition) || Object.keys(definition).some(key=>!['fields','sections','presets'].includes(key)) ||
      !Array.isArray(definition.fields) || !definition.fields.length || !Array.isArray(definition.sections) || !Array.isArray(definition.presets)) throw new Error('Invalid Studio configuration');
  const fields = definition.fields.map(entry => {
    const field = {...expandStudioField(entry)};
    if (field.kind === 'collection') {
      if (Object.keys(field).some(key=>!['kind','key','label','description','default','itemFields','minItems','maxItems','itemLabelKey','itemPreviewOwnedKeys'].includes(key)) ||
          !nonempty(field.key) || !nonempty(field.label) || (field.description!==undefined && !nonempty(field.description)) ||
          !Number.isInteger(field.minItems) || !Number.isInteger(field.maxItems) || field.minItems<0 || field.maxItems>12 || field.minItems>field.maxItems ||
          !Array.isArray(field.itemFields) || !field.itemFields.length || field.itemFields.length>8 ||
          field.itemFields.some(item=>!object(item))) throw new Error('Invalid Studio collection: ' + field.key);
      const itemFields = field.itemFields.map(expandStudioField);
      if (itemFields.some(item=>!['text','boolean','choice','number'].includes(item.kind)||item.visual!==undefined)) throw new Error('Invalid Studio collection: ' + field.key);
      field.itemFields = resolveStudioConfiguration({fields:itemFields,sections:[{label:'Item',keys:itemFields.map(item=>item.key)}],presets:[]}).fields;
      if (field.itemLabelKey!==undefined && !field.itemFields.some(item=>item.key===field.itemLabelKey&&item.kind==='text')) throw new Error('Invalid Studio item label: ' + field.key);
      if (field.itemPreviewOwnedKeys!==undefined && (!Array.isArray(field.itemPreviewOwnedKeys) || new Set(field.itemPreviewOwnedKeys).size!==field.itemPreviewOwnedKeys.length || field.itemPreviewOwnedKeys.some(key=>!field.itemFields.some(item=>item.key===key)))) throw new Error('Invalid Studio preview-owned item fields: ' + field.key);
      if (!validValue(field,field.default)) throw new Error('Invalid Studio collection default: ' + field.key);
      return field;
    }
    if (Object.keys(field).some(key=>!['kind','key','label','default','description','options','min','max','step','visual','editor'].includes(key)) ||
        !nonempty(field.key) || !nonempty(field.label) || !['text','boolean','choice','number'].includes(field.kind) ||
        (field.description!==undefined && !nonempty(field.description))) throw new Error('Invalid Studio field: ' + field.key);
    if (field.kind === 'choice') {
      if (!Array.isArray(field.options) || !field.options.length ||
          field.options.some(option=>!object(option)||typeof option.value!=='string'||!nonempty(option.label)||Object.keys(option).some(key=>!['value','label'].includes(key))) ||
          new Set(field.options.map(option=>option.value)).size!==field.options.length) throw new Error('Invalid Studio options: ' + field.key);
    } else if (field.options!==undefined) throw new Error('Unexpected Studio options: ' + field.key);
    if (field.editor!==undefined && (field.kind!=='choice' || field.editor!=='select' || field.options.some(option=>!option.value))) throw new Error('Invalid Studio choice editor: ' + field.key);
    if (field.visual!==undefined &&
        (field.kind!=='choice' || !Object.hasOwn(visualChoices,field.visual) ||
          field.options.some(option=>!visualChoices[field.visual].includes(option.value)))) throw new Error('Invalid Studio visual choice: ' + field.key);
    if (field.kind === 'number') {
      if (['min','max','step'].some(key=>field[key]!==undefined&&!Number.isFinite(field[key])) ||
          (field.min??-Infinity)>(field.max??Infinity) || (field.step!==undefined&&field.step<=0)) throw new Error('Invalid Studio numeric bounds: ' + field.key);
    } else if (['min','max','step'].some(key=>field[key]!==undefined)) throw new Error('Unexpected Studio numeric bounds: ' + field.key);
    if (!validValue(field,field.default)) throw new Error('Invalid Studio field default: ' + field.key);
    return field;
  });
  const byKey = new Map(fields.map(field=>[field.key,field]));
  if (byKey.size!==fields.length) throw new Error('Duplicate Studio field key');
  const grouped = new Set();
  const labels = new Set();
  for (const section of definition.sections) {
    if (!object(section)||Object.keys(section).some(key=>!['label','keys'].includes(key))||!nonempty(section.label)||!Array.isArray(section.keys)||!section.keys.length||labels.has(section.label)) throw new Error('Invalid Studio section');
    labels.add(section.label);
    for (const key of section.keys) {
      if (!byKey.has(key)||grouped.has(key)) throw new Error('Invalid Studio section field: ' + key);
      grouped.add(key);
    }
  }
  if (grouped.size!==fields.length) throw new Error('Ungrouped Studio field');
  const presetLabels=new Set();
  for (const preset of definition.presets) {
    if (!object(preset)||Object.keys(preset).some(key=>!['label','values','kind'].includes(key))||(preset.kind!==undefined && preset.kind!=='presentation')||!nonempty(preset.label)||presetLabels.has(preset.label)||!object(preset.values)||!Object.keys(preset.values).length) throw new Error('Invalid Studio preset');
    presetLabels.add(preset.label);
    for (const [key,value] of Object.entries(preset.values)) {
      if (!byKey.has(key)||!validValue(byKey.get(key),value)) throw new Error('Invalid Studio preset value: ' + key);
    }
  }
  return {fields,sections:definition.sections,presets:definition.presets};
}
