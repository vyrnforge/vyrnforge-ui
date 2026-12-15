import { AutoGrid, Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Link } from '@vyrnforge/react/link';
import { topicTitle } from '../../app/topic-search.ts';
import type { DocsLinks, Topic } from '../../app/page-model.ts';

export function CatalogGroup({label,items,apis}:{label:string;items:readonly Topic[];apis:readonly Topic[]}) {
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


export type CatalogView = 'catalog-components' | 'catalog-patterns' | 'catalog-component-api' | 'catalog-pattern-api';

const headings: Record<CatalogView, {title:string; description:string; kind:'component'|'pattern'; api:boolean}> = {
  'catalog-components': {title:'Components', description:'Explore the React component guides, interactive specimens and public APIs by responsibility.',kind:'component',api:false},
  'catalog-patterns': {title:'Patterns',description:'Compose VyrnForge capabilities for common interface tasks. Patterns provide guidance and examples without requiring an application runtime.',kind:'pattern',api:false},
  'catalog-component-api': {title:'Component API reference',description:'Explore verified public React entrypoints, types and composition contracts. API availability does not imply a complete interactive guide or release acceptance.',kind:'component',api:true},
  'catalog-pattern-api': {title:'Pattern API reference',description:'Find the patterns with an actual public React API. Guide-only compositions do not require a package entrypoint.',kind:'pattern',api:true},
};

export function ReferenceCatalog({links,view}:{links:DocsLinks;view:CatalogView}) {
  const {title,description,kind,api}=headings[view];
  const prefix=kind+':';
  const guides=links.catalog.groups.flatMap(group=>group.items).filter(topic=>topic.unit.startsWith(prefix));
  const apis=links.catalog.api.filter(topic=>topic.unit.startsWith(prefix));
  const grouped=links.catalog.groups.flatMap(group=>{
    const topics=group.items.filter(topic=>topic.unit.startsWith(prefix));
    const units=new Set(topics.map(topic=>topic.unit));
    const items=api?apis.filter(topic=>units.has(topic.unit)):topics;
    return items.length?[{label:group.label,items}]:[];
  });
  const guideUnits=new Set(guides.map(topic=>topic.unit));
  const apiOnly=apis.filter(topic=>!guideUnits.has(topic.unit));
  return <Flow as="article" gap="lg" className="vf-docs-article" data-vf-docs-react-catalog={view}>
    <Flow as="header" gap="sm" className="vf-docs-component-header">
      <Text as="p" variant="overline" className="vf-docs-eyebrow">React · {links.channel}</Text>
      <Text as="h1" variant="heading-lg">{title}</Text>
      <Text as="p" variant="body-lg" className="vf-docs-lede">{description}</Text>
      <Flow direction="inline" wrap="wrap" gap="md">
        <Link href={links.home}>Getting started</Link>
        <Link href={api?(kind==='component'?links.catalogIndex.components:links.catalogIndex.patterns):(kind==='component'?links.catalogIndex.componentApi:links.catalogIndex.patternApi)}>{api?'Browse usage guides':'Browse API reference'}</Link>
        <Link href={kind==='component'?links.catalogIndex.patterns:links.catalogIndex.components}>{kind==='component'?'Browse patterns':'Browse components'}</Link>
      </Flow>
    </Flow>
    <AutoGrid minItemSize="15rem" gap="lg" data-vf-docs-catalog-groups="">
      {grouped.map(group=><CatalogGroup key={group.label} label={group.label} items={group.items} apis={api?[]:apis}/>)}
    </AutoGrid>
    {apiOnly.length?<Flow as="section" gap="sm" data-vf-docs-catalog-api-only="">
      <Text as="h2" variant="heading-md">API reference only</Text>
      <Text as="p" tone="secondary" variant="body-sm">These surfaces have verified API reference pages but no rendered usage guide yet.</Text>
      <Flow as="ul" gap="xs">{apiOnly.map(topic=><li key={topic.href}><Link href={topic.href}>{topicTitle(topic,true)}</Link></li>)}</Flow>
    </Flow>:null}
    {!(api?apis.length:guides.length)&&!apiOnly.length?<Text as="p">No {api?'public API reference':'usage guide'} is available in this documentation build. <Link href={api?(kind==='component'?links.catalogIndex.components:links.catalogIndex.patterns):links.home}>Explore available guidance.</Link></Text>:null}
  </Flow>;
}
