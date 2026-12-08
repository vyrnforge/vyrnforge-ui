import { Directive, booleanAttribute, inject, input, output } from '@angular/core';
import { VfDialogRootDirective } from '@vyrnforge/angular/dialog';

export type AlertDialogDismissReason = 'escape' | 'close-control';
export interface AlertDialogDismissRequest {
  readonly reason: AlertDialogDismissReason;
  readonly defaultPrevented: boolean;
  preventDefault(): void;
}

// AlertDialog composes Dialog without exposing its backdrop dismissal input.
// Keep the original cancelable request object and the narrower public reason.
@Directive({
  selector: 'dialog[vfAlertDialogRoot]',
  standalone: true,
  hostDirectives: [
    {
      directive: VfDialogRootDirective,
      inputs: ['id', 'open', 'defaultOpen', 'titleId', 'descriptionId', 'initialFocus'],
      outputs: ['openChange'],
    },
  ],
  host: {
    role: 'alertdialog',
    'data-vf-alert-dialog-root': '',
  },
})
export class VfAlertDialogRootDirective {
  private readonly dialog = inject(VfDialogRootDirective);
  readonly id = this.dialog.id;
  readonly open = this.dialog.open;
  readonly defaultOpen = this.dialog.defaultOpen;
  readonly titleId = this.dialog.titleId;
  readonly descriptionId = this.dialog.descriptionId;
  readonly initialFocus = this.dialog.initialFocus;
  readonly openChange = this.dialog.openChange;
  readonly dismissRequest = output<AlertDialogDismissRequest>();
  readonly desiredOpen = this.dialog.desiredOpen;
  readonly resolvedTitleId = this.dialog.resolvedTitleId;

  constructor() {
    this.dialog.dismissRequest.subscribe((request) => {
      if (request.reason === 'backdrop') {
        request.preventDefault();
        return;
      }
      this.dismissRequest.emit(request as AlertDialogDismissRequest);
    });
  }

  requestDismiss(reason: AlertDialogDismissReason): void {
    this.dialog.requestDismiss(reason);
  }

  onCancel(event: Event): void {
    this.dialog.onCancel(event);
  }

  onClose(): void {
    this.dialog.onClose();
  }
}

@Directive({
  selector: '[vfAlertDialogTitle]',
  standalone: true,
  host: { '[attr.id]': 'id() ?? root.resolvedTitleId()', 'data-vf-alert-dialog-title': '', 'data-vf-dialog-title': '' },
})
export class VfAlertDialogTitleDirective {
  readonly root = inject(VfAlertDialogRootDirective);
  readonly id = input<string | undefined>(undefined);
}

@Directive({
  selector: '[vfAlertDialogDescription]',
  standalone: true,
  host: {
    '[attr.id]': 'id() ?? root.descriptionId() ?? (root.id() + "-description")',
    'data-vf-alert-dialog-description': '',
    'data-vf-dialog-description': '',
  },
})
export class VfAlertDialogDescriptionDirective {
  readonly root = inject(VfAlertDialogRootDirective);
  readonly id = input<string | undefined>(undefined);
}

@Directive({
  selector: '[vfAlertDialogHeader]',
  standalone: true,
  host: {
    'data-vf-dialog-header': '',
    '[attr.data-vf-dialog-divider]': 'divider() ? "" : null',
  },
})
export class VfAlertDialogHeaderDirective {
  readonly divider = input(false, { transform: booleanAttribute });
}

@Directive({
  selector: '[vfAlertDialogFooter]',
  standalone: true,
  host: {
    'data-vf-dialog-footer': '',
    '[attr.data-vf-dialog-divider]': 'divider() ? "" : null',
  },
})
export class VfAlertDialogFooterDirective {
  readonly divider = input(false, { transform: booleanAttribute });
}

@Directive({
  selector: '[vfAlertDialogBody]',
  standalone: true,
  host: { 'data-vf-alert-dialog-body': '', 'data-vf-dialog-body': '' },
})
export class VfAlertDialogBodyDirective {
  readonly root = inject(VfAlertDialogRootDirective);
}

@Directive({
  selector: 'button[vfAlertDialogCancel]',
  standalone: true,
  host: {
    type: 'button',
    'data-vf-alert-dialog-cancel': '',
    'data-vf-dialog-close': '',
    '(click)': '$event.defaultPrevented ? null : root.requestDismiss("close-control")',
  },
})
export class VfAlertDialogCancelDirective {
  readonly root = inject(VfAlertDialogRootDirective);
}

@Directive({
  selector: 'button[vfAlertDialogAction]',
  standalone: true,
  host: {
    type: 'button',
    'data-vf-alert-dialog-action': '',
    'data-vf-dialog-close': '',
    '(click)': '$event.defaultPrevented ? null : root.requestDismiss("close-control")',
  },
})
export class VfAlertDialogActionDirective {
  readonly root = inject(VfAlertDialogRootDirective);
}
