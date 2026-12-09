import { DrawerHeader, DrawerFooter } from '@vyrnforge/vue/drawer';
import { DrawerHeader as RootHeader, DrawerFooter as RootFooter } from '@vyrnforge/vue';
import { DialogHeader, DialogFooter } from '@vyrnforge/vue/dialog';
const header: typeof DialogHeader = DrawerHeader;
const footer: typeof DialogFooter = DrawerFooter;
const rootHeader: typeof DrawerHeader = RootHeader;
const rootFooter: typeof DrawerFooter = RootFooter;
void [header, footer, rootHeader, rootFooter];
