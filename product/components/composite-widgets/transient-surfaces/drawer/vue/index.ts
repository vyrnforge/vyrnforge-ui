import { defineComponent, h, type PropType } from 'vue';
import {
  DialogBody,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
  type DialogRootProps,
} from '../dialog/index.js';
import { dialogRootProps, dialogRootEmits } from '../dialog/root-contract.js';
export type DrawerPlacement = 'start' | 'end' | 'top' | 'bottom';
export interface DrawerRootProps extends DialogRootProps {
  placement?: DrawerPlacement;
}
export const DrawerRoot = defineComponent({
  name: 'VfDrawerRoot',
  inheritAttrs: false,
  props: { ...dialogRootProps, placement: { type: String as PropType<DrawerPlacement>, default: 'end' } },
  emits: dialogRootEmits,
  setup(props, { attrs, slots, emit }) {
    return () => {
      const { placement, ...modalProps } = props;
      return h(
        DialogRoot,
        {
          ...attrs,
          ...modalProps,
          'data-vf-drawer-root': '',
          'data-vf-placement': placement,
          'onUpdate:modelValue': (value) => emit('update:modelValue', value),
          onOpenChange: (value) => emit('openChange', value),
          onDismissRequest: (request) => emit('dismissRequest', request),
        },
        slots.default?.(),
      );
    };
  },
});
export const DrawerTitle = DialogTitle;
export const DrawerDescription = DialogDescription;
export const DrawerBody = DialogBody;
export const DrawerHeader = DialogHeader;
export const DrawerFooter = DialogFooter;
export const DrawerClose = DialogClose;
