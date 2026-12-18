import { defineComponent, h } from 'vue';
import type { PropType } from 'vue';
import {
  resolveIconAccessibility,
  resolveIconGlyph,
  type IconDefinition,
  type IconShape,
  type IconSize,
  type IconVariant,
} from '@vyrnforge/web/icon';

export type { IconDefinition, IconShape, IconSize, IconVariant } from '@vyrnforge/web/icon';

export const Icon = defineComponent({
  name: 'VfIcon',
  inheritAttrs: false,
  props: {
    icon: { type: Object as PropType<IconDefinition>, required: true },
    variant: { type: String as PropType<IconVariant>, default: 'outlined' },
    shape: { type: String as PropType<IconShape>, default: 'rounded' },
    size: { type: String as PropType<IconSize>, default: 'md' },
    label: { type: String, default: undefined },
  },
  setup(props, { attrs }) {
    return () => {
      const glyph = resolveIconGlyph(props.icon, props.variant, props.shape);
      const { label } = resolveIconAccessibility(props.label);
      const safeAttrs = { ...attrs };
      delete safeAttrs.role;
      delete safeAttrs.tabIndex;
      delete safeAttrs.tabindex;
      delete safeAttrs['aria-label'];
      delete safeAttrs['aria-hidden'];
      delete safeAttrs.viewBox;
      return h('svg', {
        ...safeAttrs,
        viewBox: props.icon.viewBox,
        focusable: 'false',
        role: label ? 'img' : undefined,
        'aria-label': label,
        'aria-hidden': label ? undefined : 'true',
        'data-vf-icon': '',
        'data-vf-icon-name': props.icon.name,
        'data-vf-variant': props.variant,
        'data-vf-shape': props.shape,
        'data-vf-size': props.size,
      }, glyph.paths.map((path) => h('path', {
        d: path.d,
        fill: path.fill,
        stroke: path.stroke,
        'stroke-width': path.strokeWidth,
        'stroke-linecap': path.strokeLinecap,
        'stroke-linejoin': path.strokeLinejoin,
        'opacity': path.opacity,
        'stroke-dashoffset': path.strokeDashoffset,
        'stroke-dasharray': path.strokeDasharray,
        'stroke-miterlimit': path.strokeMiterlimit,
        'stroke-opacity': path.strokeOpacity,
        'fill-opacity': path.fillOpacity,
        'fill-rule': path.fillRule,
        'transform': path.transform,
      })));
    };
  }
});
