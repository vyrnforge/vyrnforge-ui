import { Icon, SvgIcon } from '@vyrnforge/react/icon';
import { Text } from '@vyrnforge/react/text';
import { sunIcon } from '@vyrnforge/icons/sun';
import { moonIcon } from '@vyrnforge/icons/moon';
import { maximizeIcon } from '@vyrnforge/icons/maximize';
import { minusIcon } from '@vyrnforge/icons/minus';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';
import type { Field } from '../../../../../playground-config.mjs';

export type VisualChoiceKind = NonNullable<Field['visual']> | 'preview-width' | 'preview-theme' | 'preview-direction';
interface GlyphProps { kind: VisualChoiceKind; value: string }

/** Schematic editor artwork, never an interactive or measured specimen. */
export function ChoiceGlyph({ kind, value }: GlyphProps) {
  if (kind === 'control-size') return <Text as="span" variant="label-md" aria-hidden="true">
    {value === 'inherit' ? 'Default' : value === 'sm' ? 'S' : value === 'md' ? 'M' : 'L'}
  </Text>;
  if (kind === 'preview-width' && value === 'fluid') return <Icon icon={maximizeIcon} />;
  if (kind === 'preview-theme') return value === 'inherit' ?
    <Text as="span" variant="label-md" aria-hidden="true">Page</Text> :
    <Icon icon={value === 'light' ? sunIcon : moonIcon} />;
  if (kind === 'preview-direction') return <Text as="span" variant="label-md" aria-hidden="true">{value === 'inherit' ? 'Auto' : value.toUpperCase()}</Text>;
  // A standard FAB has equal width and height. Rounded uses a larger
  // corner radius; square has the ordinary control radius, not zero.
  if (kind === 'shape') return <SvgIcon size="lg" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {value === 'round' ? <circle cx="12" cy="12" r="9.5" /> :
      <rect x="2.5" y="2.5" width="19" height="19" rx={value === 'rounded' ? 5.5 : 1.5} />}
    <path d="M8 12h8m-4-4v8" />
  </SvgIcon>;
  if (kind === 'artwork' && value === 'none') return <Icon icon={minusIcon} />;
  if (kind === 'artwork' && value === 'icon only') return <Icon icon={bookmarkIcon} />;
  const placement = value.split('-');
  return <SvgIcon size="lg" viewBox="0 0 40 28"
    fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {kind === 'action-variant' && <>
      <rect x="4" y="6" width="32" height="16" rx="3" className={'vf-docs-glyph-variant-' + value} stroke={value === 'ghost' ? 'none' : 'currentColor'} />
      <path d="M13 14h14" className={value === 'primary' ? 'vf-docs-glyph-on-fill' : undefined} strokeWidth="2.5" />
    </>}
    {kind === 'tone' && <circle cx="20" cy="14" r="9" className="vf-docs-tone-swatch" data-vf-docs-tone={value} />}
    {kind === 'placement' && <>
      <rect x="4" y="3" width="32" height="22" rx="2" opacity=".55" />
      <circle className="vf-docs-glyph-logical" cx={value === 'inline' ? 20 : placement[1] === 'start' ? 11 : 29}
        cy={value === 'inline' ? 14 : placement[0] === 'top' ? 9 : 19} r="3.5" fill="currentColor" stroke="none" />
    </>}
    {kind === 'artwork' && <>
      <rect x="4" y="6" width="32" height="16" rx="3" />
      {value !== 'none' && <path d={value === 'icon only' ? 'M20 9v10m-5-5h10' : 'M13 10v8m-4-4h8'} strokeWidth="2" />}
      {value !== 'icon only' && <path d={value === 'none' ? 'M11 14h18' : 'M21 14h9'} strokeWidth="2.5" />}
    </>}
    {kind === 'action-presentation' && (value === 'fab' ? <>
      <circle cx="20" cy="14" r="10" fill="currentColor" />
      <path d="M20 9v10m-5-5h10" className="vf-docs-glyph-on-fill" strokeWidth="2" />
    </> : <><rect x="4" y="6" width="32" height="16" rx="3" fill="currentColor" /><path d="M12 14h16" className="vf-docs-glyph-on-fill" strokeWidth="2.5" /></>)}
    {kind === 'preview-width' && <><rect x={value === '320' ? 14 : value === '480' ? 10 : value === '768' ? 5 : 2}
      y={value === '320' ? 3 : value === '480' ? 3 : 5} width={value === '320' ? 12 : value === '480' ? 20 : value === '768' ? 30 : 36}
      height={value === '320' || value === '480' ? 22 : 18} rx="2" />
      <path d="M17 25h6" /></>}
  </SvgIcon>;
}
