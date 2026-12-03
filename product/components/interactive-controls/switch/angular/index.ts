import { Directive, input, inject, ElementRef, DestroyRef, afterNextRender } from '@angular/core';
import { connectSwitch } from '@vyrnforge/web/switch';

@Directive({
  selector: 'input[vfSwitch]', standalone: true,
  host: {
    'data-vf-switch': '', type: 'checkbox', role: 'switch',
    '[attr.data-vf-size]': 'size()', '[attr.data-vf-shape]': 'shape()',
    '[attr.data-vf-variant]': 'variant()', '[attr.data-vf-color]': 'color()',
    '[attr.aria-readonly]': 'readOnly() ? "true" : null',
    '[attr.aria-busy]': 'loading() ? "true" : null',
    '[attr.aria-disabled]': 'loading() ? "true" : null',
  },
})
export class VfSwitchDirective {
  readonly size = input<'sm' | 'md' | 'lg' | undefined>(undefined);
  readonly shape = input<'pill' | 'rounded' | 'square' | undefined>(undefined);
  readonly variant = input<'filled' | 'outlined'>('filled');
  readonly color = input<'accent' | 'success' | 'warning' | 'info' | 'danger'>('accent');
  readonly readOnly = input(false);
  readonly loading = input(false);

  constructor() {
    const native = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
    let disconnect: (() => void) | undefined;
    afterNextRender(() => { disconnect = connectSwitch(native); });
    inject(DestroyRef).onDestroy(() => disconnect?.());
  }
}
