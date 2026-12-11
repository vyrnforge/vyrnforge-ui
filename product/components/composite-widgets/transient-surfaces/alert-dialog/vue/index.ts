import { defineComponent, h } from 'vue';
import {
  DialogBody,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
  type DialogDismissReason,
  type DialogDismissRequest,
  type DialogRootProps,
} from '../dialog/index.js';
import { dialogRootProps, dialogOpenEmits, forwardDialogProps } from '../dialog/root-contract.js';
const { backdropDismiss, ...alertDialogRootProps } = dialogRootProps;
void backdropDismiss;
export type AlertDialogDismissReason = Exclude<DialogDismissReason, 'backdrop'>;
export type AlertDialogDismissRequest = Omit<DialogDismissRequest, 'reason'> & {
  readonly reason: AlertDialogDismissReason;
};
export type AlertDialogRootProps = Omit<DialogRootProps, 'backdropDismiss'>;
export const AlertDialogRoot = defineComponent({
  name: 'VfAlertDialogRoot',
  inheritAttrs: false,
  props: alertDialogRootProps,
  emits: {
    ...dialogOpenEmits,
    dismissRequest: (_request: AlertDialogDismissRequest): true => {
      void _request;
      return true;
    },
  },
  setup(props, { attrs, slots, emit }) {
    return () =>
      h(
        DialogRoot,
        {
          ...attrs,
          ...forwardDialogProps(props),
          role: 'alertdialog',
          backdropDismiss: false,
          'data-vf-alert-dialog-root': '',
          'onUpdate:modelValue': (value) => emit('update:modelValue', value),
          onOpenChange: (value) => emit('openChange', value),
          onDismissRequest: (request) => {
            if (request.reason === 'backdrop') {
              request.preventDefault();
              return;
            }
            emit('dismissRequest', request as AlertDialogDismissRequest);
          },
        },
        slots.default?.(),
      );
  },
});
export const AlertDialogTitle = DialogTitle;
export const AlertDialogDescription = DialogDescription;
export const AlertDialogBody = DialogBody;
export const AlertDialogHeader = DialogHeader;
export const AlertDialogFooter = DialogFooter;
export const AlertDialogCancel = DialogClose;
export const AlertDialogAction = DialogClose;
