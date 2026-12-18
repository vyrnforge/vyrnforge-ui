import type { ActionGroupAppearance } from '../../shared/contracts/grouping.js';
import type {
  ButtonAppearanceVariant,
  ButtonElevation,
  ButtonLegacyVariant,
  ButtonProperties,
  ButtonShape,
  ButtonSize,
  ButtonTone,
  ButtonType,
  ButtonWidth,
} from './property-types.js';

export const buttonDefaults = {
  variant: 'primary',
  tone: 'accent',
  shape: 'rounded',
  width: 'auto',
  elevation: 'none',
  disabled: false,
  loading: false,
  iconOnly: false,
} as const satisfies Readonly<ButtonProperties>;

export interface ButtonGroupDefaults {
  readonly appearance?: ActionGroupAppearance;
  readonly disabled?: boolean;
}

export interface ResolvedButtonProperties {
  readonly variant: ButtonAppearanceVariant;
  readonly legacyVariant?: ButtonLegacyVariant;
  readonly legacyPaint: boolean;
  readonly tone: ButtonTone;
  readonly size?: ButtonSize;
  readonly shape: ButtonShape;
  readonly width: ButtonWidth;
  readonly elevation: ButtonElevation;
  readonly disabled: boolean;
  readonly loading: boolean;
  readonly iconOnly: boolean;
  readonly type?: ButtonType;
}

// Adapters may pass explicitly undefined values when forwarding optional props.
type ButtonInputs = { [K in keyof ButtonProperties]?: ButtonProperties[K] | undefined };

export function resolveButtonProperties(
  properties: ButtonInputs,
  group?: ButtonGroupDefaults,
): ResolvedButtonProperties {
  const inherited = group?.appearance;
  const requested = properties.variant ?? inherited?.variant ?? buttonDefaults.variant;
  const requestedTone = properties.tone ?? inherited?.tone;
  const size = properties.size ?? inherited?.size;

  // Preserve legacy paint only when neither the caller nor the group chose a tone.
  const legacyVariant = requested === 'primary' || requested === 'secondary' ? requested : undefined;
  const variant = requested === 'primary' ? 'solid' : requested === 'secondary' ? 'outline' : requested;
  const defaultTone = requested === 'secondary' || requested === 'ghost' ? 'neutral' : buttonDefaults.tone;

  return {
    variant,
    ...(legacyVariant !== undefined && { legacyVariant }),
    legacyPaint: requestedTone === undefined && (legacyVariant !== undefined || requested === 'ghost'),
    tone: requestedTone ?? defaultTone,
    ...(size !== undefined && { size }),
    shape: properties.shape ?? inherited?.shape ?? buttonDefaults.shape,
    width: properties.width ?? buttonDefaults.width,
    elevation: properties.elevation ?? buttonDefaults.elevation,
    disabled: Boolean(properties.disabled || group?.disabled),
    loading: properties.loading ?? buttonDefaults.loading,
    iconOnly: properties.iconOnly ?? buttonDefaults.iconOnly,
    ...(properties.type !== undefined && { type: properties.type }),
  };
}
