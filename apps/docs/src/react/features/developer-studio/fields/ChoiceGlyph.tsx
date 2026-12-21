import { colors } from '@vyrnforge/react';
import { Icon, SvgIcon } from '@vyrnforge/react/icon';
import { Text } from '@vyrnforge/react/text';
import { sunIcon } from '@vyrnforge/icons/sun';
import { moonIcon } from '@vyrnforge/icons/moon';
import { monitorIcon } from '@vyrnforge/icons/monitor';
import { tabletIcon } from '@vyrnforge/icons/tablet';
import { smartphoneIcon } from '@vyrnforge/icons/smartphone';
import { minusIcon } from '@vyrnforge/icons/minus';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';
import { studioSizePresentation } from '../../../../../build-support/studio-configuration.mjs';
import type { Field } from '../../../../../playground-config.mjs';

export type VisualChoiceKind = NonNullable<Field['visual']> | 'preview-width' | 'preview-theme' | 'preview-direction';
interface GlyphProps { kind: VisualChoiceKind; value: string }

const toneColors: Readonly<Record<string, string>> = {
  accent: colors.accent, success: colors.successForeground, danger: colors.dangerForeground,
  warning: colors.warningForeground, info: colors.infoForeground, text: colors.text,
  muted: colors.muted, subtle: colors.subtle, onAccent: colors.onAccent,
};

/** Schematic editor artwork, never an interactive or measured specimen. */
export function ChoiceGlyph({ kind, value }: GlyphProps) {
  if (kind === 'control-size') return <Text as="span" variant="label-md" aria-hidden="true">
    {studioSizePresentation(value)?.short ?? value}
  </Text>;
  if (kind === 'preview-width') {
    if (value === 'fluid') return <Icon icon={monitorIcon} />;
    if (value === '320') return <Icon icon={smartphoneIcon} />;
    if (value === '768') return <Icon icon={tabletIcon} />;
  }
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
  if (kind === 'avatar-shape') return <SvgIcon size="lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
    {value === 'rounded' ? <circle cx="12" cy="12" r="9" /> : <rect x="3" y="3" width="18" height="18" />}
    <circle cx="12" cy="9" r="2.5" /><path d="M6 18c1-4 4-5 6-5s5 1 6 5" />
  </SvgIcon>;
  if (kind === 'avatar-content') return value === 'letter' ? <Text as="span" variant="label-md" aria-hidden="true">Ab</Text> :
    <SvgIcon size="lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {value === 'icon' ? <><circle cx="12" cy="8" r="3" /><path d="M5 20v-2a7 7 0 0 1 14 0v2" /></> :
        <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="16" cy="9" r="1.5" /><path d="m3 16 5-5 5 5 3-3 5 5" /></>}
    </SvgIcon>;
  if (kind === 'avatar-spacing') {
    const gap = ({overlap:5,none:8,sm:10,md:12,lg:14} as Record<string,number>)[value] ?? 8;
    return <SvgIcon size="lg" viewBox="0 0 40 28" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx={20-gap} cy="14" r="4" /><circle cx="20" cy="14" r="4" /><circle cx={20+gap} cy="14" r="4" />
    </SvgIcon>;
  }
  if (kind === 'image-ratio') {
    const [w,h] = ({natural:[32,16],'1 / 1':[22,22],'16 / 9':[32,18],'3 / 4':[18,24]} as Record<string,[number,number]>)[value] ?? [32,16];
    return <SvgIcon size="lg" viewBox="0 0 40 28" fill="none" stroke="currentColor" strokeWidth="1.6">
      <rect x={(40-w)/2} y={(28-h)/2} width={w} height={h} rx="1.5" />
    </SvgIcon>;
  }
  if (kind === 'image-fit' || kind === 'image-position') return <SvgIcon size="lg" viewBox="0 0 40 28" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="5" y="3" width="30" height="22" rx="1.5" />
    {kind === 'image-fit' && (value === 'contain' ? <><rect x="6" y="9" width="28" height="10" strokeDasharray="2 2"/><path d="m8 17 7-6 6 6 4-4 7 4"/></> :
      value === 'cover' ? <path d="M5 20 14 7l9 13 5-8 7 8" /> : <path d="M5 23 15 4l8 19 5-10 7 10" />)}
    {kind === 'image-position' && <><rect x={value === 'left' ? 7 : value === 'right' ? 23 : 15} y="6" width="10" height="16" fill="currentColor" opacity=".5"/><path d="M7 14h26" strokeDasharray="2 3"/></>}
  </SvgIcon>;
  if (kind === 'indicator-content') return <SvgIcon size="lg" viewBox="0 0 40 28" fill="none" stroke="currentColor" strokeWidth="1.5">
    <rect x="5" y="7" width="23" height="17" rx="3" opacity=".6" />
    {value === 'dot' ? <circle cx="29" cy="7" r="4" fill="currentColor" stroke="none" /> :
      <><rect x={value === 'count' ? 23 : 18} y="2" width={value === 'count' ? 12 : 19} height="11" rx="5.5" fill="currentColor" stroke="none" />
        {value === 'count' ? <path d="M28 5h3l-2 2h2v3h-3" className="vf-docs-glyph-on-fill" strokeWidth="1.2" /> :
          <path d="M22 7h11" className="vf-docs-glyph-on-fill" strokeWidth="1.8" />}</>}
  </SvgIcon>;
  if (kind === 'pill-variant' || kind === 'leading-adornment') return <SvgIcon size="lg" viewBox="0 0 40 28" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <rect x="3" y="6" width="34" height="16" rx="8" fill={kind === 'pill-variant' && value === 'filled' ? 'currentColor' : 'none'} />
    {kind === 'leading-adornment' && value === 'icon' && <path d="m8 14 4-4h4v4l-4 4z" />}
    {kind === 'leading-adornment' && value === 'avatar' && <><circle cx="12" cy="12" r="2.3"/><path d="M8 18c0-4 8-4 8 0"/></>}
    <path d={kind === 'leading-adornment' && value !== 'none' ? 'M21 14h10' : 'M12 14h16'} className={kind === 'pill-variant' && value === 'filled' ? 'vf-docs-glyph-on-fill' : undefined} strokeWidth="2.2" />
  </SvgIcon>;
  const placement = value.split('-');
  return <SvgIcon size="lg" viewBox="0 0 40 28"
    fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {kind === 'action-variant' && <>
      {value !== 'text' && <rect x="4" y="6" width="32" height="16" rx="3"
        className={'vf-docs-glyph-variant-' + (value === 'solid' ? 'primary' : value)}
        fill={value === 'soft' ? 'currentColor' : undefined} fillOpacity={value === 'soft' ? 0.25 : undefined}
        stroke={value === 'soft' ? 'none' : 'currentColor'} strokeDasharray={value === 'ghost' ? '3 3' : undefined} />}
      <path d="M13 14h14" className={value === 'primary' || value === 'solid' ? 'vf-docs-glyph-on-fill' : undefined} strokeWidth="2.5" />
    </>}
    {kind === 'tone' && <circle cx="20" cy="14" r="9" data-vf-docs-tone={value}
      fill={toneColors[value] ?? colors.muted} stroke={value === 'onAccent' ? colors.accent : 'none'} />}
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
