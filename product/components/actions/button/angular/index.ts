import {
  Component,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  input,
} from '@angular/core';

import type {
  ButtonVariant,
  ButtonTone,
  ButtonSize,
  ButtonShape,
  ButtonWidth,
  ButtonElevation,
} from '../shared/property-types.js';

import {
  resolveButtonProperties,
} from '../shared/defaults.js';

import {
  injectActionGroup,
  useActionActivation,
  ACTION_CONTENT_TEMPLATE,
} from '../../shared/angular/index.js';

export type {
  ButtonVariant,
  ButtonTone,
  ButtonSize,
  ButtonShape,
  ButtonWidth,
  ButtonElevation,
  ButtonType,
} from '../shared/property-types.js';

@Component({
  selector: 'button[vfButton]',
  standalone: true,
  exportAs: 'vfButton',

  encapsulation: ViewEncapsulation.None,

  template: ACTION_CONTENT_TEMPLATE,

  host: {
    'data-vf-action': '',
    '[attr.data-vf-fab]': 'fab() ? "" : null',
    '[attr.data-vf-fab-shape]': 'fab() ? (shape() ?? "rounded") : null',
    '[attr.data-vf-fab-tone]': 'fab() ? resolved().tone : null',
    'data-vf-button': '',

    '[attr.data-vf-variant]':
      'resolved().variant',

    '[attr.data-vf-tone]':
      'resolved().tone',

    '[attr.data-vf-size]':
      'resolved().size ?? null',

    '[attr.data-vf-shape]':
      'resolved().shape',

    '[attr.data-vf-width]':
      'resolved().width',

    '[attr.data-vf-elevation]':
      'resolved().elevation',

    '[attr.data-vf-legacy-variant]':
      'resolved().legacyVariant ?? null',

    '[attr.data-vf-legacy-paint]':
      'resolved().legacyPaint ? "" : null',

    '[attr.data-vf-loading]':
      'resolved().loading ? "" : null',

    '[attr.data-vf-icon-only]':
      'resolved().iconOnly ? "" : null',

    '[disabled]':
      'resolved().disabled',

    '[attr.aria-busy]':
      'resolved().loading ? "true" : ariaBusy()',
  },
})
export class VfButtonComponent {
  readonly variant = input<ButtonVariant>();

  readonly tone = input<ButtonTone>();

  readonly size = input<ButtonSize>();

  readonly fab = input(false, { transform: booleanAttribute });
  readonly extended = input(false, { transform: booleanAttribute });
  readonly shape = input<ButtonShape | 'round'>();

  readonly width = input<ButtonWidth>();

  readonly elevation = input<ButtonElevation>();

  readonly disabled = input(false, {
    transform: booleanAttribute,
  });

  readonly loading = input(false, {
    transform: booleanAttribute,
  });

  readonly iconOnly = input(false, {
    transform: booleanAttribute,
  });

  readonly ariaBusy =
    input<string | boolean | null>(
      null,
      { alias: 'aria-busy' },
    );

  private readonly group =
    injectActionGroup();

  readonly resolved = computed(() => {
    const variant = this.variant();
    const tone = this.tone();
    const size = this.size();
    const shape = this.shape() === 'round' ? 'pill' : this.shape() as ButtonShape | undefined;
    const width = this.width();
    const elevation = this.elevation();

    return resolveButtonProperties(
      {
        ...(variant !== undefined && { variant }),
        ...(tone !== undefined && { tone }),
        ...(size !== undefined && { size }),
        ...(shape !== undefined && { shape }),
        ...(width !== undefined && { width }),
        ...(elevation !== undefined && { elevation }),

        disabled: this.disabled(),
        loading: this.loading(),
        iconOnly: this.fab() ? !this.extended() : this.iconOnly(),
      },
      this.group(),
    );
  });

  constructor() {
    useActionActivation({
      disabled: () => this.resolved().disabled,
    });
  }
}

export {
  VfButtonComponent as VfButtonDirective,
};
// Compatibility until FAB has its own owner.
export type FabShape = 'rounded' | 'round' | 'square';
export type FabTone = 'accent' | 'neutral' | 'success' | 'danger' | 'warning' | 'info';

