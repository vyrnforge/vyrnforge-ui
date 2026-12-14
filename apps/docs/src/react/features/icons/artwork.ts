import type { IconVariant, IconShape, IconSize, TextTone } from '@vyrnforge/react/icon';
export type Choice<T extends string> = readonly [T, string];
export const variants: readonly Choice<IconVariant>[] = [['outlined','Outlined'],['filled','Filled']];
export const shapes: readonly Choice<IconShape>[] = [['rounded','Rounded'],['sharp','Sharp']];
export const sizes: readonly Choice<IconSize>[] = [['sm','Small · 16px'],['md','Medium · 20px'],['lg','Large · 24px']];
export const tones: readonly Choice<TextTone>[] = [['text','Default text'],['primary','Primary / accent'],['secondary','Secondary / muted'],['danger','Danger'],['subtle','Subtle']];
export interface Artwork { variant: IconVariant; shape: IconShape; size: IconSize; tone: TextTone }
