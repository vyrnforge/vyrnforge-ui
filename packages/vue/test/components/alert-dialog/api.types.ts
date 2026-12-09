import { AlertDialogHeader, AlertDialogFooter } from '@vyrnforge/vue/alert-dialog';
import { AlertDialogHeader as RootHeader, AlertDialogFooter as RootFooter } from '@vyrnforge/vue';
import { DialogHeader, DialogFooter } from '@vyrnforge/vue/dialog';
const header: typeof DialogHeader = AlertDialogHeader;
const footer: typeof DialogFooter = AlertDialogFooter;
const rootHeader: typeof AlertDialogHeader = RootHeader;
const rootFooter: typeof AlertDialogFooter = RootFooter;
void [header, footer, rootHeader, rootFooter];
