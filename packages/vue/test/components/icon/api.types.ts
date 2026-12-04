import { Icon, type IconShape, type IconSize, type IconVariant } from '@vyrnforge/vue/icon';
import { defineIcon } from '@vyrnforge/web/icon';
const customIcon = defineIcon({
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
const component: typeof Icon = Icon;
const variants: IconVariant[] = ['outlined', 'filled'];
const shapes: IconShape[] = ['rounded', 'sharp'];
const sizes: IconSize[] = ['sm', 'md', 'lg'];
void [component, customIcon, variants, shapes, sizes];

const valid1: InstanceType<typeof Icon>['$props'] = { icon: customIcon, variant: 'filled', shape: 'sharp', size: 'lg' };
// @ts-expect-error icon definition is required.
const invalid1: InstanceType<typeof Icon>['$props'] = { variant: 'filled' };
void [valid1, invalid1];
