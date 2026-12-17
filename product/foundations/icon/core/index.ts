/* ============================================================
 * Appearance contracts
 * ============================================================ */

export type IconVariant = 'outlined' | 'filled';
export type IconShape = 'rounded' | 'sharp';
export type IconSize = 'sm' | 'md' | 'lg';

export type IconPaint = 'none' | 'currentColor';
export type IconFillRule = 'nonzero' | 'evenodd';

export type IconStrokeLinecap = 'butt' | 'round' | 'square';
export type IconStrokeLinejoin = 'miter' | 'round' | 'bevel';

/* ============================================================
 * Shared defaults
 * ============================================================ */
// Shared defaults
export const ICON_DEFAULTS = Object.freeze({
  variant: 'outlined',
  shape: 'rounded',
  size: 'md',
  viewBox: '0 0 24 24',
} as const);

/* ============================================================
 * SVG artwork contracts
 * ============================================================ */

export interface IconPathDefinition {
  // Geometry
  readonly d: string;
  readonly transform?: string;

  //Fill
  readonly fill?: IconPaint;
  readonly fillRule?: IconFillRule;
  readonly fillOpacity?: number;

  // Stroke
  readonly stroke?: IconPaint;
  readonly strokeWidth?: number;
  readonly strokeLinecap?: IconStrokeLinecap;
  readonly strokeLinejoin?: IconStrokeLinejoin;
  readonly strokeOpacity?: number;
  readonly strokeMiterlimit?: number;
  readonly strokeDasharray?: string;
  readonly strokeDashoffset?: number;

  // Presentation
  readonly opacity?: number;
}

export interface IconGlyphDefinition {
  readonly paths: readonly IconPathDefinition[];
}

/* ============================================================
 * Icon definition contracts
 * ============================================================ */

export type IconShapeMap = Readonly<Record<IconShape, IconGlyphDefinition>>;
export type IconVariantMap = Readonly<Record<IconVariant, IconShapeMap>>;

export interface IconDefinition {
  readonly name: string;
  readonly viewBox: string;
  readonly variants: IconVariantMap;
}

/* ============================================================
 * Icon authoring contracts
 * ============================================================ */

export interface DefineIconInput {
  readonly name: string;
  readonly viewBox?: string;
  readonly outlined: IconGlyphDefinition;
  readonly filled: IconGlyphDefinition;
  readonly sharp?: {
    readonly outlined?: IconGlyphDefinition;
    readonly filled?: IconGlyphDefinition;
  };
}

/* ============================================================
 * Shared component contracts
 * ============================================================ */

export interface IconAppearance {
  readonly variant?: IconVariant;
  readonly shape?: IconShape;
  readonly size?: IconSize;
}

export interface IconOptions extends IconAppearance {
  readonly icon: IconDefinition;
  readonly label?: string;
}

export interface IconAccessibility {
  readonly label: string | undefined;
  readonly decorative: boolean;
}

export interface ResolvedIcon {
  readonly name: string;
  readonly viewBox: string;

  readonly variant: IconVariant;
  readonly shape: IconShape;
  readonly size: IconSize;

  readonly glyph: IconGlyphDefinition;
  readonly accessibility: IconAccessibility;
}

/**
 * Defines framework-neutral SVG artwork that every VyrnForge Icon renderer can consume.
 *
 * Sharp artwork is optional for icons whose authored geometry is intentionally
 * identical across the rounded and sharp shape requests.
 */
export function defineIcon(input: DefineIconInput): IconDefinition {
  return {
    name: input.name,
    viewBox: input.viewBox ?? ICON_DEFAULTS.viewBox,
    variants: {
      outlined: {
        rounded: input.outlined,
        sharp: input.sharp?.outlined ?? input.outlined,
      },
      filled: {
        rounded: input.filled,
        sharp: input.sharp?.filled ?? input.filled,
      },
    },
  };
}

export function resolveIconGlyph(
  icon: IconDefinition,
  variant: IconVariant = ICON_DEFAULTS.variant,
  shape: IconShape = ICON_DEFAULTS.shape
): IconGlyphDefinition {
  return icon.variants[variant][shape];
}

/**
 * Normalizes the accessible name of an icon.
 *
 * Icons without a non-empty label are decorative.
 * Framework renderers are responsible for mapping
 * the result to native SVG accessibility attributes.
 */
export function resolveIconAccessibility(
  label?: string
): IconAccessibility {
  const normalized = label?.trim() || undefined;

  return {
    label: normalized,
    decorative: normalized === undefined,
  };
}

export function resolveIcon(
  options: IconOptions
): ResolvedIcon {
  const {
    icon,
    variant = ICON_DEFAULTS.variant,
    shape = ICON_DEFAULTS.shape,
    size = ICON_DEFAULTS.size,
    label,
  } = options;

  return {
    name: icon.name,
    viewBox: icon.viewBox,

    variant,
    shape,
    size,

    glyph: resolveIconGlyph(icon, variant, shape),
    accessibility: resolveIconAccessibility(label),
  };
}