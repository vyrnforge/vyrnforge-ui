import { VfAlertDialogHeaderDirective, VfAlertDialogFooterDirective } from '@vyrnforge/angular/alert-dialog';
import { VfAlertDialogHeaderDirective as RootHeader, VfAlertDialogFooterDirective as RootFooter } from '@vyrnforge/angular';
const header: typeof VfAlertDialogHeaderDirective = RootHeader;
const footer: typeof VfAlertDialogFooterDirective = RootFooter;
void [header, footer];
