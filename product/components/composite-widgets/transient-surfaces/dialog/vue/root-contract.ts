import type { ExtractPropTypes, PropType } from 'vue';
import type { DialogDismissRequest, DialogRootProps } from './index.js';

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

// Vue resolves absent optional inputs to undefined internally. Omit them when
// forwarding to a public component under exactOptionalPropertyTypes.
type ResolvedDialogProps = Readonly<ExtractPropTypes<typeof dialogRootProps>>;
type ForwardedDialogProps = { readonly [Key in keyof ResolvedDialogProps]?: ResolvedDialogProps[Key] | undefined };
export function forwardDialogProps(props: ForwardedDialogProps): DialogRootProps {
  return {
    ...(props.defaultOpen === undefined ? {} : { defaultOpen: props.defaultOpen }),
    ...(props.id === undefined ? {} : { id: props.id }),
    ...(props.modelValue === undefined ? {} : { modelValue: props.modelValue }),
    ...(props.backdropDismiss === undefined ? {} : { backdropDismiss: props.backdropDismiss }),
    ...(props.titleId === undefined ? {} : { titleId: props.titleId }),
    ...(props.descriptionId === undefined ? {} : { descriptionId: props.descriptionId }),
    ...(props.initialFocus === undefined ? {} : { initialFocus: props.initialFocus }),
  };
}
