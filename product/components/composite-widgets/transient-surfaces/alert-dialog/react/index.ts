import { createElement, type ComponentProps } from 'react';
import {
  DialogBody,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
  type DialogDismissRequest,
  type DialogDismissReason,
  type DialogRootProps,
} from '@vyrnforge/react/dialog';

export type AlertDialogDismissReason = Exclude<DialogDismissReason, 'backdrop'>;
export type AlertDialogDismissRequest = Omit<DialogDismissRequest, 'reason'> & {
  readonly reason: AlertDialogDismissReason;
};
export type AlertDialogRootProps = Omit<DialogRootProps, 'backdropDismiss' | 'onDismissRequest'> & {
  onDismissRequest?: (request: AlertDialogDismissRequest) => void;
};
export function AlertDialogRoot({ onDismissRequest, ...props }: AlertDialogRootProps) {
  const rootProps = {
    ...props,
    role: 'alertdialog' as const,
    backdropDismiss: false,
    'data-vf-alert-dialog-root': '',
    onDismissRequest(request: DialogDismissRequest) {
      if (request.reason === 'backdrop') {
        request.preventDefault();
        return;
      }
      onDismissRequest?.(request as AlertDialogDismissRequest);
    },
  };
  return createElement(DialogRoot, rootProps);
}
export const AlertDialogTitle = DialogTitle;
export const AlertDialogDescription = DialogDescription;
export const AlertDialogBody = DialogBody;
export const AlertDialogHeader = DialogHeader;
export const AlertDialogFooter = DialogFooter;
export type AlertDialogHeaderProps = ComponentProps<typeof AlertDialogHeader>;
export type AlertDialogFooterProps = ComponentProps<typeof AlertDialogFooter>;
export const AlertDialogCancel = DialogClose;
export const AlertDialogAction = DialogClose;
export type AlertDialogTitleProps = ComponentProps<typeof AlertDialogTitle>;
export type AlertDialogDescriptionProps = ComponentProps<typeof AlertDialogDescription>;
export type AlertDialogBodyProps = ComponentProps<typeof AlertDialogBody>;
export type AlertDialogCancelProps = ComponentProps<typeof AlertDialogCancel>;
export type AlertDialogActionProps = ComponentProps<typeof AlertDialogAction>;
