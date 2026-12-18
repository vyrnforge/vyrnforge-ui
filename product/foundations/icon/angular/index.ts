import { Component, computed, input } from '@angular/core';
import {
  resolveIconAccessibility,
  resolveIconGlyph,
  type IconDefinition,
  type IconShape,
  type IconSize,
  type IconVariant,
} from '@vyrnforge/web/icon';

export type { IconDefinition, IconShape, IconSize, IconVariant } from '@vyrnforge/web/icon';

@Component({
  selector: 'vf-icon',
  standalone: true,
  host: { 'data-vf-icon-host': '' },
  template: `
    <svg
      data-vf-icon
      [attr.data-vf-icon-name]="icon().name"
      [attr.data-vf-variant]="variant()"
      [attr.data-vf-shape]="shape()"
      [attr.data-vf-size]="size()"
      [attr.viewBox]="icon().viewBox"
      [attr.role]="accessibleLabel() ? 'img' : null"
      [attr.aria-label]="accessibleLabel() ?? null"
      [attr.aria-hidden]="accessibleLabel() ? null : 'true'"
      focusable="false"
    >
      @for (path of glyph().paths; track $index) {
        <path
          [attr.d]="path.d"
          [attr.fill]="path.fill ?? null"
          [attr.stroke]="path.stroke ?? null"
          [attr.stroke-width]="path.strokeWidth ?? null"
          [attr.stroke-linecap]="path.strokeLinecap ?? null"
          [attr.stroke-linejoin]="path.strokeLinejoin ?? null"
          [attr.opacity]="path.opacity ?? null"
          [attr.stroke-dashoffset]="path.strokeDashoffset ?? null"
          [attr.stroke-dasharray]="path.strokeDasharray ?? null"
          [attr.stroke-miterlimit]="path.strokeMiterlimit ?? null"
          [attr.stroke-opacity]="path.strokeOpacity ?? null"
          [attr.fill-opacity]="path.fillOpacity ?? null"
          [attr.fill-rule]="path.fillRule ?? null"
          [attr.transform]="path.transform ?? null"
        />
      }
    </svg>
  `,
})
export class VfIconComponent {
  readonly icon = input.required<IconDefinition>();
  readonly variant = input<IconVariant>('outlined');
  readonly shape = input<IconShape>('rounded');
  readonly size = input<IconSize>('md');
  readonly label = input<string | undefined>(undefined);
  protected readonly accessibleLabel = computed(() => resolveIconAccessibility(this.label()).label);
  readonly glyph = computed(() => resolveIconGlyph(this.icon(), this.variant(), this.shape()));
}
