import type { AnchorPlacement } from '@vyrnforge/web';
import type { UtilityChoice } from '../components/UtilitySelect.tsx';
export type OverlayKind = 'popover'|'tooltip'|'preview-card'|'dialog'|'drawer';
export type OverlayTheme = 'light'|'dark';
export type OverlayDirection = 'ltr'|'rtl';
export type Elevation = 'default'|'subtle'|'strong';
export interface OverlaySettings {kind:OverlayKind; placement:AnchorPlacement; theme:OverlayTheme; elevation:Elevation; direction:OverlayDirection}
export const surfaces: readonly UtilityChoice<OverlayKind>[] = [
  ['popover', 'Popover · anchored interactive'],
  ['tooltip', 'Tooltip · hover/focus'],
  ['preview-card', 'PreviewCard · preview'],
  ['dialog', 'Dialog · modal'],
  ['drawer', 'Drawer · modal edge'],
];
export const placements: readonly AnchorPlacement[] = [
  'bottom-start', 'bottom', 'bottom-end',
  'top-start', 'top', 'top-end',
  'right-start', 'right', 'right-end',
  'left-start', 'left', 'left-end',
];
export const componentNames: readonly UtilityChoice<string>[] = [
  ['popover', 'Popover'], ['tooltip', 'Tooltip'], ['preview-card', 'PreviewCard'],
  ['dialog', 'Dialog'], ['alert-dialog', 'AlertDialog'], ['drawer', 'Drawer'],
];


export const placementChoices: readonly UtilityChoice<AnchorPlacement>[] = placements.map(p=>[p,p]);
