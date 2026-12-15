import { AutoGrid, Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Code, CodeBlock } from '@vyrnforge/react/code';
import { Link } from '@vyrnforge/react/link';
import { Button } from '@vyrnforge/react/button';
import { topicTitle } from '../../app/topic-search.ts';
import { CatalogGroup } from './ReferenceCatalog.tsx';
import { ShowcaseComposition } from './DiscoverySpecimens.tsx';
import type { DocsLinks } from '../../app/page-model.ts';
import { required } from './reference-model.ts';

const example = [
  "import { Button } from '@vyrnforge/react/button';",
  '',
  'export function SaveAction() {',
  '  return <Button type="button">Save changes</Button>;',
  '}',
].join('\n');

/** The overview discovers only routes admitted by the same compiler as the shell. */
export function ReactOverview({links}:{links:DocsLinks}) {
  const pkg=required(links.reactPackage,'React package metadata');
  const guides=links.catalog.groups.flatMap(group=>group.items);
  const guideUnits=new Set(guides.map(topic=>topic.unit));
  const apiOnly=links.catalog.api.filter(topic=>!guideUnits.has(topic.unit));
  const foundationLinks=[
    [links.tokens,'Design tokens','Understand semantic roles, spacing, typography and other shared values.'],
    [links.styling,'Styling & CSS','Load styles, override them safely and understand the cascade.'],
    [links.themes,'Theming','Scope themes and customize component appearance.'],
    [links.builder,'Theme Studio','Explore and export your theme using real components.'],
    [links.darkMode,'Dark mode','Support light, dark and system appearance.'],
    [links.rtl,'Right-to-left','Adapt layouts and controls to reading direction.'],
    [links.overlay,'Overlay','Compose anchored and modal experiences.'],
    [links.motion,'Motion','Use shared transitions and reduced-motion behavior.'],
  ] as const;
  return <Flow as="article" gap="2xl" className="vf-docs-article" data-vf-docs-react-overview="">
    <Flow as="header" gap="lg" className="vf-docs-component-header vf-docs-discovery-header">
      <div className="vf-docs-showcase-hero">
      <Flow gap="md" className="vf-docs-discovery-intro">
        <Text as="p" variant="overline" className="vf-docs-eyebrow">React · {links.channel}</Text>
        <Text as="h1" variant="heading-lg">VyrnForge React</Text>
        <Text as="p" variant="body-lg" className="vf-docs-lede">One foundation. Thoughtful interfaces. Build with typed React components, shared design tokens and native web semantics.</Text>
        <Flow direction="inline" wrap="wrap" gap="sm" align="center">
          <Link className="vf-docs-discovery-primary" href="#react-getting-started">Getting started <span aria-hidden="true">→</span></Link>
          <Link href={links.catalogIndex.components}>Browse components</Link>
        </Flow>
      </Flow>
      <ShowcaseComposition/>
      </div>
      <AutoGrid minItemSize="13rem" gap="sm" className="vf-docs-discovery-paths" aria-label="Explore the documentation">
        <Flow gap="xs" className="vf-docs-discovery-card">
          <Text as="p" variant="overline" tone="secondary">01 · Learn</Text>
          <Text as="h2" variant="heading-sm"><Link href="#react-foundations">Understand the foundation</Link></Text>
          <Text as="p" variant="body-sm" tone="secondary">Tokens, CSS, behavior and responsive design.</Text>
        </Flow>
        <Flow gap="xs" className="vf-docs-discovery-card">
          <Text as="p" variant="overline" tone="secondary">02 · Build</Text>
          <Text as="h2" variant="heading-sm"><Link href={links.catalogIndex.patterns}>Browse patterns</Link></Text>
          <Text as="p" variant="body-sm" tone="secondary">Practical compositions, live examples and public source.</Text>
        </Flow>
        <Flow gap="xs" className="vf-docs-discovery-card">
          <Text as="p" variant="overline" tone="secondary">03 · Customize</Text>
          <Text as="h2" variant="heading-sm"><Link href={links.builder}>Open Theme Studio</Link></Text>
          <Text as="p" variant="body-sm" tone="secondary">Explore appearance and export theme settings.</Text>
        </Flow>
      </AutoGrid>
      <Text as="p" variant="body-sm" tone="secondary" className="vf-docs-discovery-build-note">{pkg.private?'Private rebuild package — not a public registry installation.':'Package version '+pkg.version} {links.channel==='next'?'This documentation describes the next development build.':''}</Text>
    </Flow>
    <Flow as="section" gap="md" aria-labelledby="react-getting-started">
      <Text as="h2" variant="heading-md" id="react-getting-started">Getting started</Text>
      <Text as="p">Use <Code>{pkg.name}</Code> in an environment where the package and its dependencies are available. {pkg.private?'For the current rebuild, use the repository workspace or an authorized packed-package consumer. A public npm installation is not yet available.':''}</Text>
      <Flow gap="xs">
        <Text as="h3" variant="heading-sm">1. Check compatibility</Text>
        <Text as="p">Package <Code>{pkg.version}</Code>. React peer range: <Code>{pkg.reactPeer}</Code>; React DOM: <Code>{pkg.reactDomPeer}</Code>.</Text>
      </Flow>
      <Flow gap="xs">
        <Text as="h3" variant="heading-sm">2. Load shared styles</Text>
        <Text as="p">A supported CSS-aware browser build can extract component styles automatically. Otherwise import the shared stylesheet once at application startup:</Text>
        <CodeBlock tabIndex={0}>{"import '@vyrnforge/web/styles.css';"}</CodeBlock>
        <Text as="p">For server-rendered apps, deliver the extracted or explicitly imported CSS before hydration. The optional global reset is separate. <Link href={links.styling}>Read styling and SSR guidance.</Link></Text>
      </Flow>
      <Flow gap="sm">
        <Text as="h3" variant="heading-sm">3. Render your first component</Text>
        <div className="vf-docs-discovery-example">
          <Flow gap="xs" className="vf-docs-discovery-code">
            <Text as="p" variant="overline" tone="secondary">React source</Text>
            <CodeBlock tabIndex={0}>{example}</CodeBlock>
          </Flow>
          <Flow gap="sm" className="vf-docs-discovery-preview">
            <Text as="p" variant="overline" tone="secondary">Rendered example</Text>
            <Flow gap="sm" align="center" justify="center" className="vf-docs-discovery-preview-stage">
              <Button type="button">Save changes</Button>
            </Flow>
          </Flow>
        </div>
        <Text as="p">This is a native button with VyrnForge styling. Your application supplies its action, state and data. <Link href={links.guide}>Explore Button and its Playground.</Link> <Link href={links.api}>Read Button API.</Link></Text>
      </Flow>
    </Flow>
    <Flow as="section" gap="md" aria-labelledby="react-foundations">
      <Text as="h2" variant="heading-md" id="react-foundations">Foundations &amp; customization</Text>
      <Text as="p">Use the shared foundation before introducing one-off styles or interaction logic.</Text>
      <AutoGrid minItemSize="15rem" gap="lg">
        {foundationLinks.map(([href,label,description])=><Flow key={href} gap="xs" className="vf-docs-discovery-card">
          <Text as="h3" variant="heading-sm"><Link href={href}>{label}</Link></Text>
          <Text as="p" variant="body-sm" tone="secondary">{description}</Text>
        </Flow>)}
      </AutoGrid>
    </Flow>
    <Flow as="section" gap="md" aria-labelledby="react-component-catalog">
      <Text as="h2" variant="heading-md" id="react-component-catalog">Components &amp; patterns</Text>
      <Text as="p">Browse {guides.length} available React guides and {links.catalog.api.length} API destinations by responsibility. API links open source-backed reference pages where available.</Text>
      <Flow direction="inline" wrap="wrap" gap="md"><Link href={links.catalogIndex.componentApi}>All component APIs</Link><Link href={links.catalogIndex.patternApi}>All pattern APIs</Link></Flow>
      <AutoGrid minItemSize="15rem" gap="lg" data-vf-docs-overview-catalog="">
        {links.catalog.groups.filter(group=>group.items.length).map(group=><CatalogGroup key={group.label} label={group.label} items={group.items} apis={links.catalog.api}/>)}
      </AutoGrid>
      {apiOnly.length?<Flow gap="sm" data-vf-docs-overview-api-only="">
        <Text as="h3" variant="heading-sm">API reference only</Text>
        <Text as="p" variant="body-sm" tone="secondary">These public surfaces have reference documentation but no admitted showcase yet.</Text>
        <Flow as="ul" gap="xs">{apiOnly.map(topic=><li key={topic.href}><Link href={topic.href}>{topicTitle(topic,true)}</Link></li>)}</Flow>
      </Flow>:null}
    </Flow>
    <Flow as="section" gap="sm" aria-labelledby="react-further-resources">
      <Text as="h2" variant="heading-md" id="react-further-resources">Further resources</Text>
      <Text as="p"><Link href={links.icon.library}>VyrnForge Icons</Link> — explore and copy actual icon artwork.</Text>
      <Text as="p"><Link href={links.insights}>Library Insights</Link> — inspect published library measurements and their evidence.</Text>
      <Text as="p">React owns state, event handlers, refs, effects and hydration. VyrnForge supplies shared interaction contracts; your application owns data, actions, async feedback and routing. Test the resulting experience in your application, including keyboard and assistive-technology use.</Text>
    </Flow>
  </Flow>;
}
