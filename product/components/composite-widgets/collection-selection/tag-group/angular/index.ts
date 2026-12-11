import { Directive, ElementRef, inject, input, type AfterViewInit, type OnDestroy } from '@angular/core';
import { attachRemovalFocus } from './removal-focus.js';
const removeSelector = 'button[data-vf-tag-group-remove]';

@Directive({
  selector: '[vfTagGroupRoot]',
  standalone: true,
  host: { role: 'list', tabindex: '-1', 'data-vf-tag-group-root': '' },
})
export class VfTagGroupRootDirective implements AfterViewInit, OnDestroy {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private cleanup: (() => void) | undefined;
  ngAfterViewInit(): void {
    if (typeof MutationObserver !== 'undefined')
      this.cleanup = attachRemovalFocus(this.element.nativeElement, removeSelector);
  }
  ngOnDestroy(): void {
    this.cleanup?.();
  }
}
@Directive({ selector: '[vfTagGroupItem]', standalone: true, host: { role: 'listitem', 'data-vf-tag-group-item': '' } })
export class VfTagGroupItemDirective {}
@Directive({
  selector: 'button[vfTagGroupRemove]',
  standalone: true,
  host: { type: 'button', 'data-vf-tag-group-remove': '', '[attr.aria-label]': 'ariaLabel() ?? label() ?? null' },
})
export class VfTagGroupRemoveDirective {
  readonly label = input<string | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
}
