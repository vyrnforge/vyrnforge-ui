import { AutoGrid, Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Code, CodeBlock } from '@vyrnforge/react/code';
import { Link } from '@vyrnforge/react/link';
import { Button } from '@vyrnforge/react/button';
import { topicTitle } from '../../app/topic-search.ts';
import type { DocsLinks, Topic } from '../../app/page-model.ts';
import { required } from './reference-model.ts';

const example = [
  "import { Button } from '@vyrnforge/react/button';",
  '',
  'export function SaveAction() {',
  '  return <Button type="button">Save changes</Button>;',
  '}',
].join('\n');

function CatalogGroup({label,items,apis}:{label:string;items:readonly Topic[];apis:readonly Topic[]}) {
  return <Flow as="section" gap="sm" style={{minInlineSize:0,borderBlockStart:'1px solid var(--vf-color-border)',paddingBlockStart:'var(--vf-space-md)'}}>
    <Text as="h3" variant="heading-sm">{label}</Text>
    <Flow as="ul" gap="xs" style={{listStyle:'none',padding:0,margin:0}}>
      {items.map(topic=>{
        const references=apis.filter(api=>api.unit===topic.unit&&api.href!==topic.href);
        return <li key={topic.href}>
          <Flow direction="inline" wrap="wrap" align="baseline" gap="sm" justify="space-between">
            <Link href={topic.href}>{topicTitle(topic,true)}</Link>
            {references.map(api=><Link key={api.href} href={api.href} aria-label={topicTitle(api)}><Text as="span" variant="body-sm">API</Text></Link>)}
          </Flow>
        </li>;
      })}
    </Flow>
  </Flow>;
}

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
    [links.color,'Color','Explore accessible semantic color roles.'],
    [links.darkMode,'Dark mode','Support light, dark and system appearance.'],
    [links.rtl,'Right-to-left','Adapt layouts and controls to reading direction.'],
    [links.overlay,'Overlay','Compose anchored and modal experiences.'],
    [links.motion,'Motion','Use shared transitions and reduced-motion behavior.'],
  ] as const;
  return <Flow as="article" gap="2xl" className="vf-docs-article" data-vf-docs-react-overview="">
    <Flow as="header" gap="md" className="vf-docs-component-header">
      <Text as="p" variant="overline" className="vf-docs-eyebrow">React · {links.channel}</Text>
      <Text as="h1" variant="heading-lg">VyrnForge React</Text>
      <Text as="p" variant="body-lg" className="vf-docs-lede">Build accessible, themeable interfaces with typed React components, shared design tokens and native web semantics. Learn the foundation, explore live examples, and compose the capabilities your application needs.</Text>
      <Flow direction="inline" wrap="wrap" gap="md" align="center">
        <Link href="#react-getting-started">Getting started</Link>
        <Link href="#react-component-catalog">Browse components &amp; patterns</Link>
        <Link href={links.builder}>Open Theme Studio</Link>
      </Flow>
      <Text as="p" variant="body-sm" tone="secondary">{pkg.private?'Private rebuild package — not a public registry installation.':'Package version '+pkg.version} {links.channel==='next'?'This documentation describes the next development build.':''}</Text>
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
        <CodeBlock tabIndex={0}>{example}</CodeBlock>
        <Flow gap="sm" align="start" style={{padding:'var(--vf-space-md)',border:'1px solid var(--vf-color-border)',borderRadius:'var(--vf-radius-surface)'}}>
          <Text as="p" variant="body-sm" tone="secondary">Rendered example</Text>
          <Button type="button">Save changes</Button>
        </Flow>
        <Text as="p">This is a native button with VyrnForge styling. Your application supplies its action, state and data. <Link href={links.guide}>Explore Button and its Playground.</Link> <Link href={links.api}>Read Button API.</Link></Text>
      </Flow>
    </Flow>
    <Flow as="section" gap="md" aria-labelledby="react-foundations">
      <Text as="h2" variant="heading-md" id="react-foundations">Foundations &amp; customization</Text>
      <Text as="p">Use the shared foundation before introducing one-off styles or interaction logic.</Text>
      <AutoGrid minItemSize="15rem" gap="lg">
        {foundationLinks.map(([href,label,description])=><Flow key={href} gap="xs" style={{minInlineSize:0,borderBlockStart:'1px solid var(--vf-color-border)',paddingBlockStart:'var(--vf-space-sm)'}}>
          <Text as="h3" variant="heading-sm"><Link href={href}>{label}</Link></Text>
          <Text as="p" variant="body-sm" tone="secondary">{description}</Text>
        </Flow>)}
      </AutoGrid>
    </Flow>
    <Flow as="section" gap="md" aria-labelledby="react-component-catalog">
      <Text as="h2" variant="heading-md" id="react-component-catalog">Components &amp; patterns</Text>
      <Text as="p">Browse the available React guides by responsibility. Each guide teaches usage and composition; API links open source-backed reference pages where available.</Text>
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
