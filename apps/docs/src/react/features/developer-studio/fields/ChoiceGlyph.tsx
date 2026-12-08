import type { Field } from '../../../../../playground-config.mjs';

export type VisualChoiceKind = NonNullable<Field['visual']> | 'preview-width' | 'preview-theme';
interface GlyphProps { kind: VisualChoiceKind; value: string }

/** Schematic editor artwork, never an interactive or measured specimen. */
export function ChoiceGlyph({ kind, value }: GlyphProps) {
  const size = value === 'sm' ? [15, 9] : value === 'md' ? [21, 13] : [27, 17];
  const placement = value.split('-');
  return <svg className="vf-docs-choice-glyph" viewBox="0 0 40 28" aria-hidden="true" focusable="false"
    fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {kind === 'action-variant' && <>
      <rect x="4" y="6" width="32" height="16" rx="3" className={'vf-docs-glyph-variant-' + value} stroke={value === 'ghost' ? 'none' : 'currentColor'} />
      <path d="M13 14h14" className={value === 'primary' ? 'vf-docs-glyph-on-fill' : undefined} strokeWidth="2.5" />
    </>}
    {kind === 'control-size' && (value === 'inherit' ? <>
      <rect x="4" y="6" width="32" height="16" rx="3" strokeDasharray="2.5 3" />
      <path d="M11 14h18m-18 0 3-3m-3 3 3 3m15-3-3-3m3 3-3 3" />
    </> : <rect x={20 - (size[0] ?? 21)/2} y={14 - (size[1] ?? 13)/2} width={size[0]} height={size[1]} rx="2" fill="currentColor" stroke="none" />)}
    {kind === 'shape' && <rect x="7" y="5" width="26" height="18" rx={value === 'round' ? 9 : value === 'rounded' ? 4 : 0} fill="currentColor" stroke="none" />}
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
    {kind === 'preview-width' && (value === 'fluid' ? <><rect x="4" y="4" width="32" height="18" rx="2" /><path d="M10 13h20m-20 0 3-3m-3 3 3 3m17-3-3-3m3 3-3 3M16 25h8" /></> :
      <><rect x={value==='320'?14:value==='480'?11:5} y="3" width={value==='320'?12:value==='480'?18:30} height="22" rx="2" /><path d="M18 22h4" /></>)}
    {kind === 'preview-theme' && (value === 'light' ? <><circle cx="20" cy="14" r="5" /><path d="M20 3v3m0 16v3M9 14h3m16 0h3M12 6l2 2m12 12 2 2M12 22l2-2M26 8l2-2" /></> :
      value === 'dark' ? <path d="M27 17a9 9 0 0 1-12-12 10 10 0 1 0 12 12Z" /> : <><circle cx="20" cy="14" r="10" /><path d="M20 4a10 10 0 0 1 0 20Z" fill="currentColor" /></>)}
  </svg>;
}
