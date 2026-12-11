import type { PropType } from 'vue';
import type { DialogDismissRequest } from './index.js';

// Internal Vue options shared by the modal family. Not a package entrypoint.
export const dialogRootProps = {
  id: String,
  modelValue: { type: Boolean as PropType<boolean | undefined>, default: undefined },
  defaultOpen: { type: Boolean, default: false },
  backdropDismiss: { type: Boolean, default: false },
  titleId: String,
  descriptionId: String,
  initialFocus: Function as PropType<() => HTMLElement | null>,
};

export const dialogOpenEmits = {
  'update:modelValue': (_value: boolean): true => {
    void _value;
    return true;
  },
  openChange: (_value: boolean): true => {
    void _value;
    return true;
  },
};

export const dialogRootEmits = {
  ...dialogOpenEmits,
  dismissRequest: (_request: DialogDismissRequest): true => {
    void _request;
    return true;
  },
};
