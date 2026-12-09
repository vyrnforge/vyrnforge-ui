import { Directive, booleanAttribute, inject, input, type OutputEmitterRef } from '@angular/core';
import { VfDialogRootDirective } from '@vyrnforge/angular/dialog';

export type DrawerPlacement = 'start' | 'end' | 'top' | 'bottom';
export type DrawerDismissReason = 'escape' | 'backdrop' | 'close-control';
export interface DrawerDismissRequest {
  readonly reason: DrawerDismissReason;
  readonly defaultPrevented: boolean;
  preventDefault(): void;
}

// Drawer specializes the native modal Dialog contract. Keep its public
// selector, placement and typed state/intent surface; delegate the lifecycle.
@Directive({
  selector: 'dialog[vfDrawerRoot]',
  standalone: true,
  hostDirectives: [
    {
      directive: VfDialogRootDirective,
      inputs: ['id', 'open', 'defaultOpen', 'backdropDismiss', 'titleId', 'descriptionId', 'initialFocus'],
      outputs: ['openChange', 'dismissRequest'],
    },
  ],
  host: {
    'data-vf-drawer-root': '',
    '[attr.data-vf-placement]': 'placement()',
  },
})
export class VfDrawerRootDirective {
  private readonly dialog = inject(VfDialogRootDirective);
  readonly id = this.dialog.id;
  readonly open = this.dialog.open;
  readonly defaultOpen = this.dialog.defaultOpen;
  readonly backdropDismiss = this.dialog.backdropDismiss;
  readonly titleId = this.dialog.titleId;
  readonly descriptionId = this.dialog.descriptionId;
  readonly initialFocus = this.dialog.initialFocus;
  readonly placement = input<DrawerPlacement>('end');
  readonly openChange = this.dialog.openChange;
  readonly dismissRequest: OutputEmitterRef<DrawerDismissRequest> = this.dialog.dismissRequest;
  readonly desiredOpen = this.dialog.desiredOpen;
  readonly resolvedTitleId = this.dialog.resolvedTitleId;

  requestDismiss(reason: DrawerDismissReason): void {
    this.dialog.requestDismiss(reason);
  }

  onCancel(event: Event): void {
    this.dialog.onCancel(event);
  }

  onClose(): void {
    this.dialog.onClose();
  }

  onPointerDown(event: PointerEvent): void {
    this.dialog.onPointerDown(event);
  }

  onPointerCancel(): void {
    this.dialog.onPointerCancel();
  }

  onClick(event: MouseEvent): void {
    this.dialog.onClick(event);
  }
}

@Directive({
  selector: '[vfDrawerTitle]',
  standalone: true,
  host: { '[attr.id]': 'id() ?? root.resolvedTitleId()', 'data-vf-drawer-title': '', 'data-vf-dialog-title': '' },
})
export class VfDrawerTitleDirective {
  readonly root = inject(VfDrawerRootDirective);
  readonly id = input<string | undefined>(undefined);
}

@Directive({
  selector: '[vfDrawerDescription]',
  standalone: true,
  host: {
    '[attr.id]': 'id() ?? root.descriptionId() ?? (root.id() + "-description")',
    'data-vf-drawer-description': '',
    'data-vf-dialog-description': '',
  },
})
export class VfDrawerDescriptionDirective {
  readonly root = inject(VfDrawerRootDirective);
  readonly id = input<string | undefined>(undefined);
}

@Directive({
  selector: '[vfDrawerHeader]',
  standalone: true,
  host: {
    'data-vf-dialog-header': '',
    '[attr.data-vf-dialog-divider]': 'divider() ? "" : null',
  },
})
export class VfDrawerHeaderDirective {
  readonly divider = input(false, { transform: booleanAttribute });
}

@Directive({
  selector: '[vfDrawerFooter]',
  standalone: true,
  host: {
    'data-vf-dialog-footer': '',
    '[attr.data-vf-dialog-divider]': 'divider() ? "" : null',
  },
})
export class VfDrawerFooterDirective {
  readonly divider = input(false, { transform: booleanAttribute });
}

@Directive({
  selector: '[vfDrawerBody]',
  standalone: true,
  host: { 'data-vf-drawer-body': '', 'data-vf-dialog-body': '' },
})
export class VfDrawerBodyDirective {
  readonly root = inject(VfDrawerRootDirective);
}

@Directive({
  selector: 'button[vfDrawerClose]',
  standalone: true,
  host: {
    type: 'button',
    'data-vf-drawer-close': '',
    'data-vf-dialog-close': '',
    '(click)': '$event.defaultPrevented ? null : root.requestDismiss("close-control")',
  },
})
export class VfDrawerCloseDirective {
  readonly root = inject(VfDrawerRootDirective);
}
