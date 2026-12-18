import type { ActionAppearance, ActionAppearanceValue } from '../../shared/contracts/appearance.js';
import type { ActionContent } from '../../shared/contracts/content.js';
import type { ActionButtonInteraction, ActionType } from '../../shared/contracts/interaction.js';

export type ButtonAppearanceVariant = ActionAppearanceValue<'variant'>;
export type ButtonLegacyVariant = 'primary' | 'secondary';
export type ButtonVariant = ButtonAppearanceVariant | ButtonLegacyVariant;
export type ButtonTone = ActionAppearanceValue<'tone'>;
export type ButtonSize = ActionAppearanceValue<'size'>;
export type ButtonShape = ActionAppearanceValue<'shape'>;
export type ButtonWidth = ActionAppearanceValue<'width'>;
export type ButtonElevation = ActionAppearanceValue<'elevation'>;
export type ButtonType = ActionType;

export interface ButtonAppearance extends Omit<ActionAppearance, 'variant'> {
  variant?: ButtonVariant;
}

export interface ButtonProperties<TContent = unknown>
  extends ButtonAppearance, ActionContent<TContent>, ActionButtonInteraction {}
