import type { DialogDismissReason, DialogDismissRequest, DialogRootProps } from '@vyrnforge/vue/dialog';
import { DialogBody, DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogRoot, DialogTitle } from '@vyrnforge/vue/dialog';
import { DialogFooter as RootFooter, DialogHeader as RootHeader } from '@vyrnforge/vue';

const root: DialogRootProps = {
  defaultOpen: false,
  backdropDismiss: true,
  descriptionId: 'dialog-description',
  initialFocus: () => null,
};
const reasons: DialogDismissReason[] = ['escape', 'backdrop', 'close-control'];
const accept = (request: DialogDismissRequest) => request.defaultPrevented;
const components = [DialogRoot, DialogTitle, DialogDescription, DialogBody, DialogClose, DialogHeader, DialogFooter];
// @ts-expect-error Unsupported dismissal reasons are not public API.
const invalidReason: DialogDismissReason = 'outside-click';
void [root, reasons, accept, components, invalidReason];

const valid1: InstanceType<typeof DialogRoot>['$props'] = { ...root, modelValue: true };
// @ts-expect-error model value is boolean.
const invalid1: InstanceType<typeof DialogRoot>['$props'] = { modelValue: 'open' };
void [valid1, invalid1];

const validHeader: InstanceType<typeof DialogHeader>['$props'] = { divider: true };
const validFooter: InstanceType<typeof DialogFooter>['$props'] = { divider: false };
// @ts-expect-error Divider is a boolean presentation option.
const invalidDivider: InstanceType<typeof DialogHeader>['$props'] = { divider: 'yes' };
const rootHeader: typeof DialogHeader = RootHeader;
const rootFooter: typeof DialogFooter = RootFooter;
void [validHeader, validFooter, invalidDivider, rootHeader, rootFooter];
