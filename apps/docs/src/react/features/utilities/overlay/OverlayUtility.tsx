import { useState } from 'react';
import { Text } from '@vyrnforge/react/text';
import { Flow, AutoGrid } from '@vyrnforge/react/layout';
import { Link } from '@vyrnforge/react/link';
import type { AnchorPlacement } from '@vyrnforge/web';
import { UtilitySections, renderUtilityInline } from '../components/UtilitySections.tsx';
import { UtilitySelect } from '../components/UtilitySelect.tsx';
import { reactConsumerSections } from '../../../../../react-content-policy.mjs';
import { sectionId, type UtilityGuide } from '../guide-model.ts';
import { surfaces, placementChoices, componentNames, type OverlayKind, type OverlayTheme, type OverlayDirection, type Elevation } from './overlay-model.ts';
import { OverlayPreview } from './OverlayPreview.tsx';
import { OverlaySource } from './OverlaySource.tsx';

function OverlayPlayground() {
  const [kind,setKind]=useState<OverlayKind>('popover');
  const [placement,setPlacement]=useState<AnchorPlacement>('bottom-start');
  const [theme,setTheme]=useState<OverlayTheme>('light');
  const [direction,setDirection]=useState<OverlayDirection>('ltr');
  const [elevation,setElevation]=useState<Elevation>('default');
  const settings={kind,placement,theme,direction,elevation};
  const anchored=['popover','tooltip','preview-card'].includes(kind);
  const supportsElevation=kind==='popover'||kind==='preview-card';
  return <Flow as="section" gap="md" aria-labelledby="overlay-playground-title">
    <Text as="h2" variant="heading-md" id="overlay-playground-title">Interactive overlay playground</Text>
    <Text as="p">Select a public component, placement, theme, writing direction, and shadow override. The surface below uses VyrnForge React components with canonical Web CSS.</Text>
    <AutoGrid as="div" minItemSize="11rem" gap="md" className="vf-docs-overlay-controls">
      <UtilitySelect id="overlay-kind" label="Surface" value={kind} onChange={setKind} options={surfaces} />
      <UtilitySelect id="overlay-placement" label="Anchored placement" value={placement} onChange={setPlacement} disabled={!anchored} options={placementChoices} />
      <UtilitySelect<OverlayTheme> id="overlay-theme" label="Preview theme" value={theme} onChange={setTheme} options={ [['light','Light'],['dark','Dark']] } />
      <UtilitySelect<OverlayDirection> id="overlay-direction" label="Text direction" value={direction} onChange={setDirection} options={ [['ltr','Left to right'],['rtl','Right to left']] } />
      <UtilitySelect<Elevation> id="overlay-elevation" label="Popover elevation override" value={elevation} onChange={setElevation} disabled={!supportsElevation} options={ [['default','Default'],['subtle','Subtle · shadow-sm'],['strong','Strong · shadow-lg']] } />
    </AutoGrid>
    <OverlayPreview key={kind} {...settings} />
    <OverlaySource {...settings} />
    <Text as="p" variant="body-sm">Trigger and close parts render their own native buttons. Their optional public Button styling hooks reuse VyrnForge’s shared Web presentation; do not nest a Button inside them. Modal backdrop, focus, and dismissal policies stay with the selected component.</Text>
  </Flow>;
}
export function OverlayUtility({guide,links}:{guide:UtilityGuide;links:{overlayComponentSource:Record<string,string>}}) {
  const sections:UtilityGuide['sections']=reactConsumerSections(guide);
  return <div className="vf-docs-content-grid vf-docs-usage-guide-layout" data-vf-docs-react-overlay-utility="">
    <Flow as="article" gap="3xl" className="vf-docs-article">
      <header className="vf-docs-component-header">
        <Text as="p" variant="overline" className="vf-docs-eyebrow">Utilities</Text>
        <Text as="h1" variant="heading-lg">{guide.title}</Text>
        <Text as="p" variant="body-lg">Shared overlay usage and customization without a generic Overlay runtime.</Text>
        {guide.intro.map((block,i)=>block.type==='list'?<Flow as="ul" key={i} gap="xs">{block.items.map((item,j)=><li key={j}>{renderUtilityInline(item)}</li>)}</Flow>:<Text as="p" key={i}>{renderUtilityInline(block.text)}</Text>)}
      </header>
      <OverlayPlayground />
      <Text as="p">Customize Popover and PreviewCard elevation with ThemeScope tokens.shadow.popover and a shared shadow scale such as tokens.shadow.lg. Tooltip and modal elevation are not controlled by this override.</Text>
      <UtilitySections guide={guide} prefix="overlay-" />
      <Flow as="section" gap="sm" aria-labelledby="overlay-component-links">
        <Text as="h2" variant="heading-md" id="overlay-component-links">React component sources</Text>
        <Text as="p">Each surface has its own public React API, but dedicated React API guide pages are not yet available. These links open the real React implementation sources rather than silently switching to Native Web.</Text>
        <Flow as="ul" gap="xs">{componentNames.map(([id,label])=><li key={id}><Link href={links.overlayComponentSource[id] ?? '#overlay-component-links'}>{label+' React source'}</Link></li>)}</Flow>
      </Flow>
    </Flow>
    <aside className="vf-docs-toc-region"><nav className="vf-docs-toc" aria-label="On this page">
      <Text as="p">On this page</Text><ol>
        <li><Link href="#overlay-playground-title">Live playground</Link></li>
        {sections.map(section=><li key={section.heading}><Link href={'#'+sectionId('overlay-',section.heading)}>{section.heading}</Link></li>)}
        <li><Link href="#overlay-component-links">Component references</Link></li>
      </ol>
    </nav></aside>
  </div>;
}
