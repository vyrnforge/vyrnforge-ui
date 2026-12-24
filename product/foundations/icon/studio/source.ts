import type { IconVariant, IconShape, IconSize, TextTone } from '@vyrnforge/react/icon';
import { attribute } from '../../../../tooling/studio/authoring.tsx';

export interface Artwork { variant: IconVariant; shape: IconShape; size: IconSize; tone: TextTone }

export function codeFor(entry: { name: string; exportName: string }, {variant,shape,size,tone}: Artwork, label = '') {
  return "import { Icon } from '@vyrnforge/react/icon';\n" +
    "import { " + entry.exportName + " } from '@vyrnforge/icons/" + entry.name + "';\n" +
    "import '@vyrnforge/web/styles/icon.css';\n\n" +
    '<Icon icon={' + entry.exportName + '} variant="' + variant +
    '" shape="' + shape + '" size="' + size + '" tone="' + tone + '"' +
    (label.trim() ? ' ' + attribute('label', label.trim()) : '') + ' />';
}
