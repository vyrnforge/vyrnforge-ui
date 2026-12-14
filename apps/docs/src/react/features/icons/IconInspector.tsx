import { useClipboardFeedback } from '../../shared/actions/useClipboardFeedback.ts';
import { Icon } from '@vyrnforge/react/icon';
import { Button } from '@vyrnforge/react/button';
import { Text } from '@vyrnforge/react/text';
import { Code, CodeBlock } from '@vyrnforge/react/code';
import { AutoGrid, Flow } from '@vyrnforge/react/layout';
import { variants, shapes } from './artwork.ts';
import type { Artwork } from './artwork.ts';
import { codeFor, type IconEntry } from './icon-model.ts';

export function IconInspector({ selected, artwork }: { selected: IconEntry; artwork: Artwork }) {
  const { variant, shape, tone } = artwork;
  const glyph = selected.definition.variants?.[variant]?.[shape];
  const strokes = [...new Set((glyph?.paths ?? []).map(path => path.strokeWidth).filter(width => width !== undefined))];
  const snippet = codeFor(selected, artwork);
  const { copy, pending, feedback } = useClipboardFeedback(snippet);
  return <Flow as="aside" gap="md" className="vf-docs-icon-inspector" aria-label="Selected icon details" data-vf-docs-icon-inspector="">
    <div className="vf-docs-icon-inspector-heading"><Text as="h3" variant="heading-sm">{selected.name}</Text><Text as="p" variant="body-sm">{selected.category}</Text></div>
    <div className="vf-docs-icon-preview"><Icon icon={selected.definition} {...artwork} label={selected.name + ' preview'} /></div>
    <Flow as="section" gap="sm" aria-labelledby="vf-docs-icon-comparison-heading">
      <Text as="h4" variant="heading-xs" id="vf-docs-icon-comparison-heading">All four artwork combinations</Text>
      <AutoGrid as="ul" gap="xs" minItemSize="7rem" className="vf-docs-icon-variant-grid">
        {variants.flatMap(([variantValue, variantLabel]) => shapes.map(([shapeValue, shapeLabel]) => <li key={variantValue + '-' + shapeValue}>
          <Icon icon={selected.definition} variant={variantValue} shape={shapeValue} size="lg" tone={tone} label={selected.name + ', ' + variantLabel + ', ' + shapeLabel} />
          <Text as="span" variant="body-sm">{variantLabel + ' / ' + shapeLabel}</Text>
        </li>))}
      </AutoGrid>
    </Flow>
    <dl className="vf-docs-icon-facts">
      <div><dt>Official name</dt><dd><Code>{selected.name}</Code></dd></div>
      <div><dt>ViewBox</dt><dd>{selected.definition.viewBox}</dd></div>
      <div><dt>Artwork</dt><dd>{variant + ' / ' + shape}</dd></div>
      <div><dt>Authored paths</dt><dd>{String(glyph?.paths?.length ?? 0)}</dd></div>
      <div><dt>Path stroke width</dt><dd>{strokes.length ? strokes.join(', ') : 'None (filled paths)'}</dd></div>
    </dl>
    <Text as="p" className="vf-docs-icon-help">Stroke widths and geometry belong to the authored glyph, not a public Icon stroke prop. For custom geometry, use defineIcon; React-only SVG artwork can use SvgIcon or createSvgIcon.</Text>
    <div className="vf-docs-icon-copy">
      <Button type="button" size="sm" variant="secondary" loading={pending === 'name'} aria-disabled={pending !== null || undefined} onClick={() => void copy({ key: 'name', text: selected.name, success: 'Icon name copied' })}>Copy name</Button>
      <Button type="button" size="sm" variant="secondary" loading={pending === 'usage'} aria-disabled={pending !== null || undefined} onClick={() => void copy({ key: 'usage', text: snippet, success: 'Usage code copied' })}>Copy usage</Button>
    </div>
    <Text as="p" role="status" aria-live="polite" className="vf-docs-icon-copy-status">{feedback}</Text>
    <CodeBlock tabIndex={0}>{snippet}</CodeBlock>
    <Text as="p" className="vf-docs-icon-help">Gallery previews are explicitly labeled; application icons are decorative by default. Use label only for standalone meaning, or name the owning Button or Link instead.</Text>
  </Flow>;
}
