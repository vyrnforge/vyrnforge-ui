import { VfDrawerHeaderDirective, VfDrawerFooterDirective } from '@vyrnforge/angular/drawer';
import { VfDrawerHeaderDirective as RootHeader, VfDrawerFooterDirective as RootFooter } from '@vyrnforge/angular';
const header: typeof VfDrawerHeaderDirective = RootHeader;
const footer: typeof VfDrawerFooterDirective = RootFooter;
void [header, footer];
