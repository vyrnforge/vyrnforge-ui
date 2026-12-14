import type { MotionEffect, MotionDirection } from '@vyrnforge/react';
import { tokens } from '@vyrnforge/react';
import type { UtilityChoice } from '../components/UtilitySelect.tsx';
import type { UtilityGuide } from '../guide-model.ts';
import type { StudioGuideBlock } from '../../developer-studio/model.ts';
export type ControlDuration='default'|'fast'|'none';
export type Easing='standard'|'linear';
export type PreviewTheme='light'|'dark';
export type EntranceDuration='default'|'fast'|'slow';
export type Target='button'|'switch'|'group';
export type Direction='ltr'|'rtl';
export const durations:readonly UtilityChoice<ControlDuration>[]=[['default','Default · 120ms'],['fast','Custom · 80ms'],['none','Custom · 0ms']];
export const easings:readonly UtilityChoice<Easing>[]=[['standard','Standard'],['linear','Linear override']];
export const themes:readonly UtilityChoice<PreviewTheme>[]=[['light','Light'],['dark','Dark']];
export const entranceDurations:readonly UtilityChoice<EntranceDuration>[]=[['default','Default · 320ms'],['fast','Fast · 200ms'],['slow','Slow · 480ms']];
export const effects:readonly UtilityChoice<MotionEffect>[]=[['fade','Fade'],['grow','Grow'],['slide','Slide'],['zoom','Zoom'],['fade-slide','Fade + slide'],['pop','Pop']];
export const origins:readonly UtilityChoice<MotionDirection>[]=[['block-end','From bottom'],['block-start','From top'],['inline-start','From inline start'],['inline-end','From inline end']];
export const targets:readonly UtilityChoice<Target>[]=[['button','Button'],['switch','Switch'],['group','Composition']];
export const directions:readonly UtilityChoice<Direction>[]=[['ltr','Left to right'],['rtl','Right to left']];
// Use exported React aliases, not a duplicate token catalogue.
export function reactMotionGuide(guide:UtilityGuide):UtilityGuide {
  const aliases=Object.entries(tokens.motion).map(([role,reference]):[string,string]=>[reference.slice(4,-1),'tokens.motion.'+role]);
  const text=(value:string)=>aliases.reduce((result,[name,alias])=>result.replaceAll('`'+name+'`','`'+alias+'`'),value);
  const block=(item:StudioGuideBlock):StudioGuideBlock=>item.type==='list'?{...item,items:item.items.map(text)}:item.type==='paragraph'?{...item,text:text(item.text)}:item;
  return {...guide,intro:guide.intro.map(block),sections:guide.sections.map(section=>({...section,blocks:section.blocks.map(block)}))};
}
