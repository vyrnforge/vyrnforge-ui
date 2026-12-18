import { expect,it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolveStudioConfiguration } from './studio-configuration.mjs';
import { propertyContractProfile } from './property-contracts.mjs';
const configuration=path=>JSON.parse(readFileSync(new URL('../../../'+path,import.meta.url),'utf8')).configuration;
it('keeps Slider and RangeSlider on one bound definition while retaining different step semantics',()=>{
 const slider=configuration('product/components/interactive-controls/slider/docs/studio.json');
 const interval=configuration('product/components/composite-widgets/choice-value/range-slider/docs/studio.json');
 for(const id of ['forms.range-minimum','forms.range-maximum']) {
   expect(slider.fields.filter(f=>f.contract===id)).toHaveLength(1);
   expect(interval.fields.filter(f=>f.contract===id)).toHaveLength(1);
   const key=id.endsWith('minimum')?'min':'max';
   expect(resolveStudioConfiguration(slider).fields.find(f=>f.key===key)).toEqual(resolveStudioConfiguration(interval).fields.find(f=>f.key===key));
 }
 expect(propertyContractProfile('forms.slider-step')).toBe('slider-step');
 expect(propertyContractProfile('forms.interval-step')).toBe('interval-step');
 expect(resolveStudioConfiguration(slider).fields.find(f=>f.key==='step').options.map(o=>o.value)).toEqual(['any','1','5','25']);
 expect(resolveStudioConfiguration(interval).fields.find(f=>f.key==='step').options.map(o=>o.value)).toEqual(['1','5','10']);
});
