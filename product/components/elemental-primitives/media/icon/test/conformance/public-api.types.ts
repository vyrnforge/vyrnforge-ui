import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import { defineIcon, type IconDefinition } from '@vyrnforge/web/icon';
import type { bookmarkIcon } from '@vyrnforge/icons/bookmark';
import type { IconVariant as ReactVariant, IconShape as ReactShape, IconSize as ReactSize } from '@vyrnforge/react/icon';
import type { IconVariant as AngularVariant, IconShape as AngularShape, IconSize as AngularSize } from '@vyrnforge/angular/icon';
import type { IconVariant as VueVariant, IconShape as VueShape, IconSize as VueSize } from '@vyrnforge/vue/icon';
import type { IconVariant as ElementsVariant, IconShape as ElementsShape, IconSize as ElementsSize } from '@vyrnforge/elements/icon';

declare const catalogDefinition: typeof bookmarkIcon;
const compatibleDefinition: IconDefinition = catalogDefinition;
const customDefinition: IconDefinition = defineIcon({
  name: 'custom-diamond',
  outlined: {
    paths: [{
      d: 'M12 4 20 12 12 20 4 12 12 4Z',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.75,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }],
  },
  filled: {
    paths: [{ d: 'M12 3 21 12 12 21 3 12 12 3Z', fill: 'currentColor' }],
  },
});
type Variant = 'outlined' | 'filled';
type Shape = 'rounded' | 'sharp';
type Size = 'sm' | 'md' | 'lg';
const variants: [ExactUnion<ReactVariant, Variant>, ExactUnion<AngularVariant, Variant>, ExactUnion<VueVariant, Variant>, ExactUnion<ElementsVariant, Variant>] = [true, true, true, true];
const shapes: [ExactUnion<ReactShape, Shape>, ExactUnion<AngularShape, Shape>, ExactUnion<VueShape, Shape>, ExactUnion<ElementsShape, Shape>] = [true, true, true, true];
const sizes: [ExactUnion<ReactSize, Size>, ExactUnion<AngularSize, Size>, ExactUnion<VueSize, Size>, ExactUnion<ElementsSize, Size>] = [true, true, true, true];
void [compatibleDefinition, customDefinition, variants, shapes, sizes];
