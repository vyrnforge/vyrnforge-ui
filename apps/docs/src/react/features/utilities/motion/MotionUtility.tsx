import { useMemo,useState } from 'react';
import type { ThemeMotionOverrides } from '@vyrnforge/react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Link } from '@vyrnforge/react/link';
import { UtilitySections,renderUtilityInline } from '../components/UtilitySections.tsx';
import { reactConsumerSections } from '../../../../../react-content-policy.mjs';
import { sectionId,type UtilityGuide } from '../guide-model.ts';
import { reactMotionGuide,type PreviewTheme,type ControlDuration,type Easing } from './motion-model.ts';
import { MotionEffectsPlayground } from './MotionEffectsPlayground.tsx';
import { AutomaticMotionExamples } from './AutomaticMotionExamples.tsx';
import { ControlMotionPlayground } from './ControlMotionPlayground.tsx';

interface MotionLinks {tokens:string;styling:string;overlay:string;motionButton:string}
function MotionPlaygrounds({overlayHref}:{overlayHref:string}) {
  const [duration,setDuration]=useState<ControlDuration>('default');
  const [easing,setEasing]=useState<Easing>('standard');
  const [theme,setTheme]=useState<PreviewTheme>('light');
  const motion=useMemo<ThemeMotionOverrides>(()=>({
    ...(duration==='fast'?{controlDuration:'80ms'}:{}),
    ...(duration==='none'?{controlDuration:'0ms'}:{}),
    ...(easing==='linear'?{standardEasing:'linear'}:{})
  }),[duration,easing]);
  return <>
    <MotionEffectsPlayground theme={theme} motion={motion}/>
    <AutomaticMotionExamples theme={theme} overlayHref={overlayHref}/>
    <ControlMotionPlayground theme={theme} duration={duration} easing={easing} motion={motion} onTheme={setTheme} onDuration={setDuration} onEasing={setEasing}/>
  </>;
}
export function MotionUtility({guide:sharedGuide,links}:{guide:UtilityGuide;links:MotionLinks}) {
  const guide=useMemo(()=>reactMotionGuide(sharedGuide),[sharedGuide]);
  const sections:UtilityGuide['sections']=reactConsumerSections(guide);
  return <div className="vf-docs-content-grid vf-docs-usage-guide-layout" data-vf-docs-react-motion-utility="">
    <Flow as="article" gap="3xl" className="vf-docs-article">
      <header className="vf-docs-component-header">
        <Text as="p" variant="overline" className="vf-docs-eyebrow">Utilities</Text>
        <Text as="h1" variant="heading-lg">{guide.title}</Text>
        <Text as="p" variant="body-lg">React Motion effects, shared timing, and accessible visual feedback.</Text>
        {guide.intro.map((block,i)=>block.type==='list'?<Flow as="ul" key={i} gap="xs">{block.items.map((item,j)=><li key={j}>{renderUtilityInline(item)}</li>)}</Flow>:<Text as="p" key={i}>{renderUtilityInline(block.text)}</Text>)}
      </header>
      <MotionPlaygrounds overlayHref={links.overlay}/>
      <UtilitySections guide={guide} prefix="motion-"/>
      <Flow as="section" gap="sm" aria-labelledby="motion-related-links">
        <Text as="h2" variant="heading-md" id="motion-related-links">Related guidance</Text>
        <Flow as="ul" gap="xs"><li><Link href={links.tokens}>Design tokens</Link></li><li><Link href={links.styling}>Styling and CSS</Link></li><li><Link href={links.overlay}>Overlay utility</Link></li><li><Link href={links.motionButton}>Button component</Link></li></Flow>
      </Flow>
    </Flow>
    <aside className="vf-docs-toc-region"><nav className="vf-docs-toc" aria-label="On this page"><Text as="p">On this page</Text><ol>
      <li><Link href="#motion-playground-title">Live playground</Link></li>
      <li><Link href="#motion-component-examples-title">Built-in component motion</Link></li>
      {sections.map(section=><li key={section.heading}><Link href={'#'+sectionId('motion-',section.heading)}>{section.heading}</Link></li>)}
      <li><Link href="#motion-related-links">Related guidance</Link></li>
    </ol></nav></aside>
  </div>;
}
