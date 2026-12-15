import { AutoGrid, Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Link } from '@vyrnforge/react/link';
import { topicTitle } from '../../app/topic-search.ts';
import { discoverySpecimens } from './DiscoverySpecimens.tsx';
import type { DocsLinks, Topic } from '../../app/page-model.ts';

export function CatalogGroup({label,items,apis,level='h3',id}:{label:string;items:readonly Topic[];apis:readonly Topic[];level?:'h2'|'h3';id?:string}) {
  return <Flow as="section" gap="sm" className="vf-docs-discovery-catalog-group" id={id}>
    <Flow direction="inline" align="baseline" justify="space-between" gap="sm" wrap="wrap">
      <Text as={level} variant="heading-sm">{label}</Text>
      <Text as="span" variant="body-sm" tone="secondary">{items.length}</Text>
    </Flow>
    <Flow as="ul" gap="none" className="vf-docs-discovery-catalog-list">
      {items.map(topic=>{
        const references=apis.filter(api=>api.unit===topic.unit&&api.href!==topic.href);
        return <li key={topic.href}>
          <Flow direction="inline" wrap="wrap" align="center" gap="sm" justify="space-between" className="vf-docs-discovery-catalog-row">
            <Link href={topic.href} className="vf-docs-discovery-catalog-title">{topicTitle(topic,true)}</Link>
            {references.map(api=><Link key={api.href} href={api.href} aria-label={topicTitle(api)} className="vf-docs-discovery-api-link"><Text as="span" variant="body-sm">API</Text></Link>)}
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
  const featured=kind==='component'&&!api?guides.filter(topic=>discoverySpecimens[topic.unit]):[];
  const featuredUnits=new Set(featured.map(topic=>topic.unit));
  const grouped=links.catalog.groups.flatMap(group=>{
    const topics=group.items.filter(topic=>topic.unit.startsWith(prefix));
    const units=new Set(topics.map(topic=>topic.unit));
    const items=api?apis.filter(topic=>units.has(topic.unit)):topics.filter(topic=>!featuredUnits.has(topic.unit));
    return items.length?[{label:group.label,items}]:[];
  });
  const guideUnits=new Set(guides.map(topic=>topic.unit));
  const apiOnly=apis.filter(topic=>!guideUnits.has(topic.unit));
  return <Flow as="article" gap="lg" className="vf-docs-article" data-vf-docs-react-catalog={view}>
    <Flow as="header" gap="sm" className="vf-docs-component-header vf-docs-discovery-header">
      <Text as="p" variant="overline" className="vf-docs-eyebrow">React · {links.channel}</Text>
      <Text as="h1" variant="heading-lg">{title}</Text>
      <Text as="p" variant="body-lg" className="vf-docs-lede">{description}</Text>
      <Flow direction="inline" wrap="wrap" gap="md">
        <Link href={links.home}>Getting started</Link>
        <Link href={api?(kind==='component'?links.catalogIndex.components:links.catalogIndex.patterns):(kind==='component'?links.catalogIndex.componentApi:links.catalogIndex.patternApi)}>{api?'Browse usage guides':'Browse API reference'}</Link>
        <Link href={kind==='component'?links.catalogIndex.patterns:links.catalogIndex.components}>{kind==='component'?'Browse patterns':'Browse components'}</Link>
      </Flow>
    </Flow>
    <Flow direction="inline" gap="sm" align="center" wrap="wrap" as="nav" aria-label="Catalog categories" className="vf-docs-discovery-category-links">
      {featured.length?<Link href="#catalog-live-specimens">Live specimens</Link>:null}
      {grouped.map((group,index)=><Link key={group.label} href={'#catalog-category-'+index}>{group.label}</Link>)}
      {apiOnly.length?<Link href="#catalog-api-only">API reference only</Link>:null}
    </Flow>
    {featured.length?<Flow as="section" gap="md" id="catalog-live-specimens" data-vf-docs-live-specimens="">
      <Text as="h2" variant="heading-md">Explore live components</Text>
      <Text as="p" tone="secondary" variant="body-sm">A selection of real components to try. All other guides remain available below.</Text>
      <AutoGrid minItemSize="14rem" gap="md">
        {featured.map(topic=>{
          const Specimen=discoverySpecimens[topic.unit];
          const references=apis.filter(reference=>reference.unit===topic.unit&&reference.href!==topic.href);
          return <Flow as="article" key={topic.href} gap="sm" className="vf-docs-specimen-card">
            <div className="vf-docs-specimen-card-stage">{Specimen?<Specimen/>:null}</div>
            <Flow direction="inline" wrap="wrap" align="center" justify="space-between" gap="sm">
              <Text as="h3" variant="heading-sm"><Link href={topic.href}>{topicTitle(topic,true)}</Link></Text>
              {references.map(reference=><Link key={reference.href} href={reference.href} aria-label={topicTitle(reference)} className="vf-docs-discovery-api-link">API</Link>)}
            </Flow>
          </Flow>;
        })}
      </AutoGrid>
    </Flow>:null}
    <AutoGrid minItemSize="15rem" gap="md" data-vf-docs-catalog-groups="">
      {grouped.map((group,index)=><CatalogGroup key={group.label} label={group.label} items={group.items} apis={api?[]:apis} level="h2" id={'catalog-category-'+index}/>)}
    </AutoGrid>
    {apiOnly.length?<Flow as="section" gap="sm" id="catalog-api-only" data-vf-docs-catalog-api-only="">
      <Text as="h2" variant="heading-md">API reference only</Text>
      <Text as="p" tone="secondary" variant="body-sm">These surfaces have verified API reference pages but no rendered usage guide yet.</Text>
      <Flow as="ul" gap="xs">{apiOnly.map(topic=><li key={topic.href}><Link href={topic.href}>{topicTitle(topic,true)}</Link></li>)}</Flow>
    </Flow>:null}
    {!(api?apis.length:guides.length)&&!apiOnly.length?<Text as="p">No {api?'public API reference':'usage guide'} is available in this documentation build. <Link href={api?(kind==='component'?links.catalogIndex.components:links.catalogIndex.patterns):links.home}>Explore available guidance.</Link></Text>:null}
  </Flow>;
}
