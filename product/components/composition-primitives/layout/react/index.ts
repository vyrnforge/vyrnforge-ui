import { createElement, forwardRef } from 'react';
import type {
  ComponentPropsWithoutRef,
  ComponentPropsWithRef,
  CSSProperties,
  ReactElement,
} from 'react';

/**
 * Structural hosts only. Native interactive controls retain their own semantics.
 * The shared Web layout stylesheet owns every visual rule.
 */
export type LayoutElement =
  | 'div' | 'section' | 'header' | 'footer' | 'main' | 'aside'
  | 'article' | 'nav' | 'ul' | 'ol' | 'form' | 'fieldset' | 'label';

export type LayoutGap = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';
export type FlowDirection = 'block' | 'inline';
export type FlowWrap = 'nowrap' | 'wrap';
export type FlowAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline';
export type FlowJustify = 'start' | 'center' | 'end' | 'space-between';

export type FlowProps<Element extends LayoutElement = LayoutElement> =
  Element extends LayoutElement
    ? {
        /** A native semantic host; defaults to div. */
        as?: Element;
        direction?: FlowDirection;
        wrap?: FlowWrap;
        gap?: LayoutGap;
        align?: FlowAlign;
        justify?: FlowJustify;
      } & Omit<ComponentPropsWithoutRef<Element>, 'as' | 'direction'>
    : never;

export type AutoGridProps<Element extends LayoutElement = LayoutElement> =
  Element extends LayoutElement
    ? {
        /** A native semantic host; defaults to div. */
        as?: Element;
        gap?: LayoutGap;
        /** A CSS track length such as 12rem or 200px; falls back to 16rem. */
        minItemSize?: string;
      } & Omit<ComponentPropsWithoutRef<Element>, 'as' | 'direction'>
    : never;

// Mirrors VyrnForge Text's polymorphic React port: the public signature
// preserves host-native props and refs without a framework-neutral JSX type.
const createLayoutElement = createElement as (type: LayoutElement, props: object) => ReactElement;

const FlowImpl = forwardRef<HTMLElement, FlowProps<LayoutElement>>(function Flow(
  { as = 'div', direction = 'block', wrap, gap, align, justify, ...nativeProps },
  ref
) {
  return createLayoutElement(as, {
    ...nativeProps,
    ref,
    'data-vf-flow': '',
    'data-vf-flow-direction': direction,
    'data-vf-flow-wrap': wrap,
    'data-vf-flow-gap': gap,
    'data-vf-flow-align': align,
    'data-vf-flow-justify': justify,
  });
});

export const Flow = FlowImpl as <Element extends LayoutElement = 'div'>(
  props: FlowProps<Element> & { ref?: ComponentPropsWithRef<Element>['ref'] }
) => ReactElement | null;

const AutoGridImpl = forwardRef<HTMLElement, AutoGridProps<LayoutElement>>(function AutoGrid(
  { as = 'div', gap, minItemSize, style, ...nativeProps },
  ref
) {
  // Only this custom property is mapped. All geometry stays in canonical CSS.
  const resolvedStyle: CSSProperties | undefined = minItemSize === undefined
    ? style
    : { ...style, '--vf-auto-grid-min-item-size': minItemSize } as CSSProperties;
  return createLayoutElement(as, {
    ...nativeProps,
    ref,
    style: resolvedStyle,
    'data-vf-auto-grid': '',
    'data-vf-auto-grid-gap': gap,
  });
});

export const AutoGrid = AutoGridImpl as <Element extends LayoutElement = 'div'>(
  props: AutoGridProps<Element> & { ref?: ComponentPropsWithRef<Element>['ref'] }
) => ReactElement | null;

export type FloatPlacement = 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end';
export type FloatStrategy = 'absolute' | 'fixed';

export interface FloatProps extends ComponentPropsWithoutRef<'div'> {
  placement?: FloatPlacement;
  strategy?: FloatStrategy;
  blockOffset?: string;
  inlineOffset?: string;
  safeArea?: boolean;
}

/** CSS-only placement; the application owns the containing block and stacking. */
export const Float = forwardRef<HTMLDivElement, FloatProps>(function Float(
  { placement = 'bottom-end', strategy = 'absolute', blockOffset, inlineOffset, safeArea = true, style, ...props },
  ref
) {
  const resolvedStyle = {
    ...style,
    ...(blockOffset === undefined ? {} : { '--vf-float-block-offset': blockOffset }),
    ...(inlineOffset === undefined ? {} : { '--vf-float-inline-offset': inlineOffset })
  } as CSSProperties;
  return createElement('div', {
    ...props,
    ref,
    style: resolvedStyle,
    'data-vf-float': '',
    'data-vf-float-placement': placement,
    'data-vf-float-strategy': strategy,
    'data-vf-float-safe-area': safeArea ? '' : undefined
  });
});
