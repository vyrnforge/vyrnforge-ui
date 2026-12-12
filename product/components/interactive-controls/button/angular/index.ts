import { Directive, booleanAttribute, input } from '@angular/core';

import type { ButtonVariant, ButtonSize } from './property-types.js';
export type { ButtonVariant, ButtonSize } from './property-types.js';
export type FabShape = 'rounded' | 'round' | 'square';
export type FabTone = 'accent' | 'neutral' | 'success' | 'danger' | 'warning' | 'info';

@Directive({
  selector: 'button[vfButton]',
  standalone: true,
  host: {
    'data-vf-button': '',
    '[attr.data-vf-variant]': 'variant()',
    '[attr.data-vf-size]': 'size() ?? (fab() ? "md" : null)',
    '[attr.data-vf-loading]': 'loading() ? "" : null',
    '[attr.data-vf-icon-only]': '(fab() ? !extended() : iconOnly()) ? "" : null',
    '[attr.data-vf-fab]': 'fab() ? "" : null',
    '[attr.data-vf-fab-shape]': 'fab() ? shape() : null',
    '[attr.data-vf-fab-tone]': 'fab() ? tone() : null',
    '[attr.aria-busy]': 'loading() ? "true" : ariaBusy()',
    '[disabled]': 'disabled()'
  }
})
export class VfButtonDirective {
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize | undefined>(undefined);
  readonly loading = input(false, { transform: booleanAttribute });
  readonly iconOnly = input(false, { transform: booleanAttribute });
  readonly fab = input(false, { transform: booleanAttribute });
  readonly extended = input(false, { transform: booleanAttribute });
  readonly shape = input<FabShape>('rounded');
  readonly tone = input<FabTone>('accent');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly ariaBusy = input<string | boolean | null>(null, { alias: 'aria-busy' });
}
