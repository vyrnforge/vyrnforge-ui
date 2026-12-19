import type { iconEntries } from './catalog.ts';
import { attribute } from '../developer-studio/recipes/helpers.tsx';
import type { Artwork } from './artwork.ts';
export type IconEntry = typeof iconEntries[number];
export function codeFor(entry: IconEntry, {variant,shape,size,tone}: Artwork, label = '') {
  return "import { Icon } from '@vyrnforge/react/icon';\n" +
    "import { " + entry.exportName + " } from '@vyrnforge/icons/" + entry.name + "';\n" +
    "import '@vyrnforge/web/styles/icon.css';\n\n" +
    '<Icon icon={' + entry.exportName + '} variant="' + variant +
    '" shape="' + shape + '" size="' + size + '" tone="' + tone + '"' +
    (label.trim() ? ' ' + attribute('label', label.trim()) : '') + ' />';
}
