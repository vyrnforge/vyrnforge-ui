import { useState } from 'react';
import { Link } from '@vyrnforge/react/link';
import { Button } from '@vyrnforge/react/button';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { GuideLayout, GuideHeader, GuideSection, CodeExample } from './GuideLayout.tsx';
import type { DocsLinks } from '../../app/page-model.ts';
type Direction = 'ltr' | 'rtl';
const directions: readonly {value: Direction; label: string}[] = [{value:'ltr',label:'Left-to-right'},{value:'rtl',label:'Right-to-left'}];
const sections = [{id:'vf-docs-rtl-preview-section',title:'Writing direction'},{id:'vf-docs-rtl-integration',title:'Global and local direction'},{id:'vf-docs-rtl-boundary',title:'Direction and themes'}];
export function RtlGuide({ links }: { links: DocsLinks }) {
  const [direction, setDirection] = useState<Direction>('rtl');
  const [saved, setSaved] = useState(false);
  const rtl = direction === 'rtl';
  const source = 'import { Button, Text } from \'@vyrnforge/react\';\n\n' +
    '<section lang="' + (rtl ? 'ar' : 'en') + '" dir="' + direction + '">\n' +
    '  <Text as="p">' + (rtl ? 'مرحبا بك' : 'Welcome') + '</Text>\n' +
    '  <Text as="p">ID: <bdi dir="ltr">VF-2048</bdi></Text>\n' +
    '  <Button type="button">' + (rtl ? 'حفظ' : 'Save') + '</Button>\n' +
    '</section>';
  return <GuideLayout sections={sections}><Flow as="article" gap="2xl" className="vf-docs-article" data-vf-docs-react-rtl="">
    <GuideHeader title="Right-to-left" description="Support Arabic, Hebrew and other RTL contexts through native lang and dir attributes and logical CSS." />
    <GuideSection id="vf-docs-rtl-preview-section" title="Preview writing direction">
      <Text as="p">Change direction without changing the theme. The same components and shared stylesheet are used in both cases.</Text>
      <Flow direction="inline" wrap="wrap" gap="sm" role="group" aria-label="Writing direction" data-vf-docs-rtl-controls="">
        {directions.map(item => <Button key={item.value} type="button" variant={direction === item.value ? 'primary' : 'secondary'} aria-pressed={direction === item.value}
          onClick={() => { setDirection(item.value); setSaved(false); }}>{item.label}</Button>)}
      </Flow>
      <section lang={rtl ? 'ar' : 'en'} dir={direction} className="vf-docs-customization-preview" data-vf-docs-rtl-preview="">
        <Flow gap="sm">
          <Text as="h3" variant="heading-sm">{rtl ? 'إعدادات الحساب' : 'Account settings'}</Text>
          <Text as="p">{rtl ? 'مرحباً بك في واجهة المستخدم.' : 'Welcome to the interface.'}</Text>
          <Text as="p">{rtl ? 'رقم المرجع: ' : 'Reference number: '}<bdi dir="ltr">VF-2048</bdi></Text>
          <Button type="button" variant="primary" onClick={() => setSaved(true)}>{rtl ? 'حفظ' : 'Save'}</Button>
          <Text as="p" role="status" aria-live="polite" data-vf-docs-rtl-feedback="">{saved ? rtl ? 'تم الحفظ' : 'Saved' : ''}</Text>
        </Flow>
      </section>
      <CodeExample source={source} label="Native language and direction semantics" />
    </GuideSection>
    <GuideSection id="vf-docs-rtl-integration" title="Global and local direction">
      <Text as="p">Set dir="rtl" and the correct lang on the document root for an RTL application, or on a nested region for a localized preview. Use dir="auto" and bdi to isolate user-supplied mixed-direction fragments when appropriate.</Text>
      <CodeExample source={'<html lang="ar" dir="rtl">\n  <!-- Application markup -->\n</html>\n\n<section lang="en" dir="ltr">English subsection</section>'} label="Global and nested direction" />
    </GuideSection>
    <GuideSection id="vf-docs-rtl-boundary" title="Direction is not a theme">
      <Text as="p">VyrnForge uses CSS logical properties and normal browser bidirectional layout. Do not create an RTL theme, reverse source arrays or install a framework-specific style-flipping runtime for the shared CSS.</Text>
      <Text as="p">Portals moved outside their original DOM ancestry need an explicit direction bridge. Native dialog top-layer behavior generally retains DOM ancestry. Applications own translated content and locale policy.</Text>
      <Text as="p"><Link href={links.styling}>Styling &amp; CSS</Link>{' · '}<Link href={links.themes}>Theming</Link></Text>
    </GuideSection>
  </Flow></GuideLayout>;
}
