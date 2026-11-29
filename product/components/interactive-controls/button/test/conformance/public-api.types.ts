import type { ButtonSize as ReactSize, ButtonVariant as ReactVariant } from '@vyrnforge/react/button';
import type { ButtonSize as AngularSize, ButtonVariant as AngularVariant } from '@vyrnforge/angular/button';
import type { ButtonSize as VueSize, ButtonVariant as VueVariant } from '@vyrnforge/vue/button';

const variants: [ReactVariant, AngularVariant, VueVariant] = ['primary', 'secondary', 'ghost'];
const sizes: [ReactSize, AngularSize, VueSize] = ['sm', 'md', 'lg'];
void [variants, sizes];

import type { FabProps, FabShape, FabTone } from '@vyrnforge/react/button';
import type { FabShape as AngularShape, FabTone as AngularTone } from '@vyrnforge/angular/button';
import type { FabShape as VueShape, FabTone as VueTone } from '@vyrnforge/vue/button';
const fab: FabProps = { shape: 'round', tone: 'accent', extended: true, type: 'submit' };
const fabShapes: [FabShape, AngularShape, VueShape] = ['rounded', 'round', 'square'];
const fabTones: [FabTone, AngularTone, VueTone] = ['accent', 'danger', 'info'];
void [fab, fabShapes, fabTones];
