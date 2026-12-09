import type { DialogDismissReason, DialogDismissRequest } from '@vyrnforge/angular/dialog';
import {
  VfDialogBodyDirective,
  VfDialogCloseDirective,
  VfDialogDescriptionDirective,
  VfDialogFooterDirective,
  VfDialogHeaderDirective,
  VfDialogRootDirective,
  VfDialogTitleDirective,
} from '@vyrnforge/angular/dialog';

const reasons: DialogDismissReason[] = ['escape', 'backdrop', 'close-control'];
const accept = (request: DialogDismissRequest) => request.defaultPrevented;
const directives = [
  VfDialogRootDirective,
  VfDialogTitleDirective,
  VfDialogDescriptionDirective,
  VfDialogBodyDirective,
  VfDialogHeaderDirective,
  VfDialogFooterDirective,
  VfDialogCloseDirective,
];
// @ts-expect-error Unsupported dismissal reasons are not public API.
const invalidReason: DialogDismissReason = 'outside-click';
void [reasons, accept, directives, invalidReason];

import { VfDialogHeaderDirective as RootHeader, VfDialogFooterDirective as RootFooter } from '@vyrnforge/angular';
const header: typeof VfDialogHeaderDirective = RootHeader;
const footer: typeof VfDialogFooterDirective = RootFooter;
void [header, footer];
