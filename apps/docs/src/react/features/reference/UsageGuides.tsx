import type { ReactNode } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { CodeBlock } from '@vyrnforge/react/code';
import { Link } from '@vyrnforge/react/link';
import { DocumentationStudio, hasDocumentationStudio } from '../developer-studio/DocumentationStudio.tsx';
import { resolveStudioAdapter } from '../developer-studio/recipe-registry.ts';
import { compactWorkspaceUnits } from '../developer-studio/review-admission.mjs';
import { ExampleFrame } from '../../shared/preview/ExampleFrame.tsx';
import { syncSelectionPreviewTheme } from '../../shared/preview/selection-theme.ts';
import { topicTitle } from '../../app/topic-search.ts';
import type { DocsLinks } from '../../app/page-model.ts';
import { visibleGuideSections } from '../../../../guide-presentation.mjs';
import { slug, guideBlocks, guideSubsections, guideToc, familyNavigation, guideHeader, guidePart, type GuideSectionLink } from './GuideLayout.tsx';
import { LegacyStudioDestination } from './LegacyStudioDestination.tsx';
import { accessibilityEvidence } from './AccessibilityEvidence.tsx';
import { renderBlocks } from './GuideContent.tsx';
import { required, productRoute, type GuideUnit, type GuideExample, type GalleryUnit, type GalleryPresentation } from './reference-model.ts';

type Section = GuideSectionLink & {role?: string};
interface CompactOptions {
  focusedTitle?: boolean; attribute?: string; attributeValue?: string;
  attributes?: Record<string,string>; targets?: Record<string,string>; gallery?: GalleryPresentation;
}
const renderStandards = (references: Parameters<typeof accessibilityEvidence>[0]) => accessibilityEvidence(references,'h3',true);

function legacyStudioTargets(unit: GuideUnit, links: DocsLinks, anchor: string) {
  const prefix = anchor.replace(/playground$/, '');
  const pattern = anchor === 'react-button-group-playground';
  const button = anchor === 'react-button-playground';
  const toggle = anchor === 'react-toggle-playground';
  const split = anchor === 'react-split-button-playground';
  const destinations: Record<string,string> = Object.create(null);
  const sections = visibleGuideSections(unit.sharedContent.sections, unit.examples);
  const exampleRoute = (example: GuideExample) => button ? '#studio-playground' :
    pattern ? links.buttonGroup.examples[example.id] : toggle ? links.toggle.examples[example.id] :
    split ? productRoute(links,unit.id).exampleBase + example.id.slice(example.id.indexOf('/') + 1) + '/' : links.toggleGroup.examples[example.id];
  for (const example of unit.examples ?? []) {
    const id = example.id.slice(example.id.indexOf('/') + 1);
    const href = exampleRoute(example);
    if (!href) continue;
    destinations[prefix + 'example-' + id] = href;
    if (split) destinations[prefix + 'topic-' + id] = href;
    if (toggle && id === 'basic') destinations['react-toggle-example'] = href;
    if (toggle && id === 'icons') destinations['react-toggle-icon-example'] = href;
    const heading = button ? example.documentationSection ?? 'When to use' :
      sections.find(section => (section.sourceHeading ?? section.heading) === example.documentationSection)?.heading ??
        (toggle && id === 'basic' ? 'Native semantics and behavior' : null);
    if (heading) {
      const topic = prefix + slug(heading);
      if (!destinations[topic]) destinations[topic] = href;
      else destinations[topic + '-' + id] = href;
    }
  }
  const sectionTab = (heading: string) => pattern ? (links.studioPage?.current?.reference?.standards ? '#studio-standards' : '#studio-playground') : /styling|sizing|layout|token|adaptation/i.test(heading) ? '#studio-css' :
    /accessibility|focus|keyboard|semantics|interaction|contract|evidence/i.test(heading) ? '#studio-standards' : '#studio-api';
  for (const section of unit.sharedContent.sections) {
    const id = slug(section.heading);
    destinations[prefix + id] ??= sectionTab(section.heading);
    if (button) destinations['react-button-use-' + id] ??= sectionTab(section.heading);
  }
  for (const suffix of ['setup', 'reference', 'related', 'guidelines']) destinations[prefix + suffix] ??= pattern ? '#studio-playground' : '#studio-api';
  if (button) {
    destinations['react-setup'] = '#studio-api';
    destinations['react-reference'] = '#studio-api';
    destinations['react-button-native-baseline'] = '#studio-standards';
    destinations['react-button-react-icon-actions'] = '#studio-playground';
  }
  return destinations;
}


function compactComponentGuide(unit: GuideUnit | null | undefined, links: DocsLinks, title: string, attribute: string, anchor: string, options: CompactOptions = {}) {
  if (!unit?.sharedContent) return null;
  const shared = unit.sharedContent;
  const titleText = options.focusedTitle ? shared.title : links.studioPage?.family?.label ?? shared.title;
  return <Flow as="article" gap="md" className="vf-docs-article vf-docs-usage-guide vf-docs-compact-component"
    {...{[attribute]:options.attributeValue ?? (attribute === 'data-vf-docs-react-component' ? 'button' : ''), ...options.attributes}}>
    <LegacyStudioDestination targets={options.targets ?? legacyStudioTargets(unit,links,anchor)} />
    <Flow as="header" gap="xs">
      <Text as="h1" variant="heading-lg">{titleText}</Text>
      {links.studioPage?.family?.description
        ? <Text as="p" variant="body-lg" tone="secondary">{links.studioPage.family.description}</Text>
        : <Text as="div" variant="body-lg">{renderBlocks(shared.intro,'body-lg')}</Text>}
      {unit.id === 'icon' && <Link href={links.icon.library}>Browse all icons</Link>}
    </Flow>
    {guidePart({id:anchor,heading:'Playground'},[<DocumentationStudio key="studio" links={links} title={title} explorer standalone compact renderStandards={renderStandards} />])}
  </Flow>;
}
export function buttonUsageGuide(button: GuideUnit | null | undefined, links: DocsLinks) {
  if (!button?.sharedContent) return null;
  return <Flow as="article" gap="sm" className="vf-docs-article vf-docs-usage-guide vf-docs-compact-component" data-vf-docs-react-component="button">
    <Flow direction="inline" align="center" gap="sm" className="vf-docs-studio-path">
      <Link href={links.catalogIndex.components}>Components</Link>
      <Text tone="secondary" aria-hidden="true">/</Text>
      <Text>Actions</Text>
      <Text tone="secondary" aria-hidden="true">/</Text>
      <Text as="h1" variant="label-md">{links.studioPage?.family?.label ?? button.sharedContent.title}</Text>
    </Flow>
    <Flow as="section" id="react-button-playground" aria-label="Button playground">
      <DocumentationStudio links={links} title="Button" explorer standalone compact renderStandards={renderStandards} />
    </Flow>
  </Flow>;
}
export function buttonGroupUsage(group: GuideUnit | null | undefined, links: DocsLinks) {
  return compactComponentGuide(group,links,'Button Group','data-vf-docs-react-button-group','react-button-group-playground');
}
export function toggleUsage(toggle: GuideUnit | null | undefined, links: DocsLinks, group=false) {
  return compactComponentGuide(toggle,links,group?'ToggleGroup':'ToggleButton',group?'data-vf-docs-react-toggle-group':'data-vf-docs-react-toggle',group?'react-toggle-group-playground':'react-toggle-playground');
}
function ExampleSource({source}:{source:string}) {
  return <details className="vf-docs-source-disclosure"><summary>View React TSX source</summary><CodeBlock tabIndex={0}>{source}</CodeBlock></details>;
}
export function selectionGuide(unit: GuideUnit, links: DocsLinks) {
  const prefix='react-'+unit.id+'-';
  const routeLinks=required(links.selection[unit.id],unit.id+' selection routes');
  const topics=visibleGuideSections(unit.sharedContent.sections,unit.examples).map(section=>({...section,id:prefix+slug(section.heading)}));
  const setup={id:prefix+'setup',heading:'Get started'};
  const sections=[...(unit.frameworkContent?[setup]:[]),...topics];
  const adapter=resolveStudioAdapter(links.studioPage?.current);
  const playgroundSection={id:prefix+'playground',heading:'Playground'};
  const ownerKey=(unit.guideOnly?'pattern:':'component:')+unit.id;
  if(compactWorkspaceUnits.has(ownerKey)) return compactUsageArticle(unit,links,sections,playgroundSection.id,{attribute:'data-vf-docs-react-selection',attributeValue:unit.id});
  return <div className="vf-docs-content-grid vf-docs-usage-guide-layout">
    {guideToc(adapter?[playgroundSection,...sections]:sections)}
    <Flow as="article" gap="2xl" className="vf-docs-article vf-docs-usage-guide" data-vf-docs-react-selection={unit.id}>
      {guideHeader(unit.sharedContent,unit.guideOnly?'React · Patterns · Forms':'React · Components · Forms',unit.standardReferences)}
      {adapter?guidePart(playgroundSection,[<DocumentationStudio key="studio" links={links} title={unit.title}/>]):null}
      {familyNavigation(links)}
      {unit.frameworkContent?guidePart(setup,guideBlocks(unit.frameworkContent,'React setup')):null}
      {topics.map(section=>guidePart(section,[
        ...renderBlocks(section.blocks),...guideBlocks(unit.frameworkContent,section.heading),
        ...unit.examples.filter(example=>example.documentationSection===(section.sourceHeading??section.heading)).map(example=><Flow as="article" gap="sm" key={example.id} className="vf-docs-example" data-vf-docs-react-selection-example={example.id}>
          <Text as="h3" variant="heading-sm">{example.title}</Text><Text as="p">{example.description}</Text>
          <ExampleFrame className="vf-docs-react-example-frame" data-vf-docs-example-id={example.id} title={'React '+example.title+' example'}
            src={required(routeLinks.examples[example.id],example.id+' example')} sandbox="allow-scripts allow-forms" loading="lazy" onLoad={event=>syncSelectionPreviewTheme(event.currentTarget)}
            style={{minBlockSize:example.id==='slider/sizes'?'36rem':example.id==='slider/tooltips'?'18rem':['checkbox/basic','checkbox/sizes','radio/sizes'].includes(example.id)?'10rem':example.id.endsWith('/basic')?'12rem':'19rem'}} />
          <ExampleSource source={example.source}/>
        </Flow>),
        ...(section.heading==='Related controls'?[<Flow as="ul" gap="sm" className="vf-docs-related-links" key="related">
          {routeLinks.api?<li key="api"><Link href={routeLinks.api}>{unit.title+' API'}</Link></li>:null}
          {(unit.id==='slider'?[]:['checkbox','radio','checkbox-group','radio-group']).filter(id=>id!==unit.id).map(id=><li key={id}><Link href={required(links.selection[id],id+' selection routes').guide}>{id.split('-').map(part=>part.charAt(0).toUpperCase()+part.slice(1)).join(' ')}</Link></li>)}
        </Flow>]:[])
      ]))}
    </Flow>
  </div>;
}
function compactExample(example: GuideExample,links: DocsLinks,component='badge',topicHeading='') {
  const slug=example.id.slice(component.length+1),componentTitle=component.charAt(0).toUpperCase()+component.slice(1);
  const href=productRoute(links,component).exampleBase+slug+'/';
  return <article key={example.id} id={'react-'+component+'-example-'+slug} className="vf-docs-example" {...{['data-vf-docs-react-'+component+'-example']:example.id}}>
    {example.title===topicHeading?null:<Flow as="header" direction="inline" wrap="wrap" gap="lg" align="start" justify="space-between" className="vf-docs-example-header">
      <div><Text as="h3" variant="heading-sm">{example.title}</Text><Text as="p">{example.description}</Text></div>
    </Flow>}
    {component==='app-shell'&&slug==='adaptive-workspace'?<Text as="p"><Link href={href}>Open full adaptive workspace</Link></Text>:null}
    <ExampleFrame className="vf-docs-react-example-frame" title={'React '+example.title+' '+componentTitle+' example'} src={href} sandbox={links.studioPage?.current.exampleFrame?.forms?'allow-scripts allow-forms':'allow-scripts'} loading={slug==='basic'?'eager':'lazy'} {...(component==='chip'?{'data-vf-docs-example-id':example.id}:{})}/>
    <ExampleSource source={example.source}/>
  </article>;
}
export function appShellUsage(unit: GuideUnit,links: DocsLinks) {
  const sections=[
    {id:'react-app-shell-preview',heading:'Playground',role:'playground'},
    {id:'react-app-shell-setup',heading:'Get started'},
    {id:'react-app-shell-anatomy',heading:'Anatomy and composition'},
    {id:'react-app-shell-navigation',heading:'Responsive navigation'},
    {id:'react-app-shell-tokens',heading:'Customize layout'},
    {id:'react-app-shell-reference',heading:'Related guidance'},
  ] as const;
  if(compactWorkspaceUnits.has('component:app-shell')) return compactUsageArticle(unit,links,sections,sections[0].id,{attribute:'data-vf-docs-react-app-shell'});
  const basic=required(unit.examples.find(example=>example.id==='app-shell/basic'),'AppShell basic example');
  const route=productRoute(links,'app-shell');
  return <div className="vf-docs-content-grid vf-docs-usage-guide-layout vf-docs-app-shell-guide-layout">
    {guideToc(sections)}
    <Flow as="article" gap="2xl" className="vf-docs-article vf-docs-usage-guide" data-vf-docs-react-app-shell="">
      {guideHeader(unit.sharedContent,'React · Layout & Structure',unit.standardReferences)}
      {familyNavigation(links)}
      {guidePart(sections[0],[<Text as="p" key="intro">Review projects, inspect live local review progress, explore report recovery states and adjust appearance or density in Settings. Resize the same workspace and copy its generated React source with companion CSS.</Text>,<DocumentationStudio key="studio" links={links} title="AppShell"/>,<Link key="full" href={route.exampleBase+'adaptive-workspace/'}>Open full adaptive workspace</Link>])}
      {guidePart(sections[1],[...guideBlocks(unit.frameworkContent,'React setup'),compactExample(basic,links,'app-shell')])}
      {guidePart(sections[2],guideSubsections(unit.sharedContent,['Anatomy','Optional regions'],'react-app-shell-anatomy'))}
      {guidePart(sections[3],guideSubsections(unit.sharedContent,['Compact and responsive navigation','Adaptive workspace composition','Integrated project navigation'],'react-app-shell-navigation'))}
      {guidePart(sections[4],[...guideBlocks(unit.frameworkContent,'React tokens'),...guideBlocks(unit.frameworkContent,'Responsive workspace')])}
      {guidePart(sections[5],[<Flow as="ul" gap="sm" className="vf-docs-related-links" key="related">
        <li><Link href={required(route.api,'AppShell API')}>AppShell public React API</Link></li>
        <li><Link href={productRoute(links,'side-nav').guide}>SideNav destinations and collapsed presentation</Link></li>
        <li><Link href={productRoute(links,'drawer').guide}>Drawer composition and focus</Link></li>
        <li><Link href={links.themes}>Theme and token customization</Link></li>
      </Flow>])}
    </Flow>
  </div>;
}
function compactArticleTargets(unit: GuideUnit, links: DocsLinks, sections: readonly Section[], prefix: string, gallery?: GalleryPresentation) {
  const targets: Record<string,string> = Object.create(null);
  const examples = links.studioPage?.current?.reference?.examples ?? [];
  const byId = new Map(examples.map(example => [example.id, example.href]));
  const tabFor = (heading: string) => /styling|token|customization|appearance|sizing/i.test(heading) ? '#studio-css' :
    /accessibility|behavior|keyboard|semantics|guidance|usage|boundaries|when to use/i.test(heading) ? '#studio-standards' : '#studio-api';
  for (const section of sections) {
    if (section.role === 'playground' || section.id.endsWith('-playground')) continue;
    targets[section.id] = section.role === 'guidance' ? '#studio-standards' : tabFor(section.heading);
  }
  for (const example of unit.examples ?? []) {
    const href = byId.get(example.id);
    if (!href) continue;
    const id = example.id.slice(unit.id.length + 1);
    targets[gallery ? galleryExampleId(unit, example, gallery) : prefix + '-example-' + id] = href;
    if (example.documentationSection) targets[prefix + '-' + slug(example.documentationSection)] ??= href;
  }
  for (const section of unit.sharedContent.sections ?? []) targets[prefix + '-guidance-' + slug(section.heading)] ??= tabFor(section.heading);
  for (const section of unit.frameworkContent?.sections ?? []) {
    const target = tabFor(section.heading);
    targets[prefix + '-configuration-' + slug(section.heading)] ??= target;
    targets[prefix + '-integration-' + slug(section.heading)] ??= target;
  }
  // Preserve the former gallery's reference destination without its layout metadata.
  targets[prefix + '-related'] ??= '#studio-api';
  for (const group of gallery?.guidance ?? []) {
    if (group.anchorPrefix) for (const heading of group.headings) targets[group.anchorPrefix + '-' + slug(heading)] ??= tabFor(heading);
  }
  return targets;
}

function compactUsageArticle(unit: GuideUnit,links: DocsLinks,sections: readonly Section[],anchor: string,options: CompactOptions={}) {
  return compactComponentGuide(unit,links,unit.title,options.attribute??'data-vf-docs-react-'+unit.id,anchor,{focusedTitle:true,...options,targets:compactArticleTargets(unit,links,sections,'react-'+unit.id,options.gallery)});
}
export function productUsageGuide(unit: GuideUnit,links: DocsLinks) {
  if(unit.id==='split-button') return compactComponentGuide(unit,links,unit.title,'data-vf-docs-react-'+unit.id,'react-'+unit.id+'-playground');
  const hasStudio=hasDocumentationStudio(links.studioPage),compact=hasStudio&&compactWorkspaceUnits.has(unit.kind+':'+unit.id);
  const prefix='react-'+unit.id;
  const hasReactTokens=unit.frameworkContent?.sections.some(section=>section.heading==='React tokens');
  const frameworkSections=unit.frameworkContent?.sections.filter(section=>!['React setup','React tokens'].includes(section.heading)).map(section=>section.heading)??[];
  const category=links.catalog.groups.find(group=>group.items.some(topic=>topic.unit===unit.kind+':'+unit.id));
  const sections=[
    ...(hasStudio?[{id:prefix+'-playground',heading:'Playground'}]:[]),
    {id:prefix+'-setup',heading:'Get started'},{id:prefix+'-examples',heading:'Examples'},
    ...(hasReactTokens?[{id:prefix+'-tokens',heading:'React tokens'}]:[]),
    ...(frameworkSections.length?[{id:prefix+'-configuration',heading:unit.id==='combobox'?'Selection and customization':'React configuration'}]:[]),
    {id:prefix+'-guidelines',heading:'Usage and accessibility'},
    ...(unit.apiAvailable?[{id:prefix+'-reference',heading:'Related API'}]:[]),
  ];
  if(compact) return compactUsageArticle(unit,links,sections,prefix+'-playground');
  const bodies: Record<string,()=>readonly ReactNode[]>={
    [prefix+'-playground']:()=>[<DocumentationStudio key="studio" links={links} title={unit.title} compact={compact} explorer={compact} renderStandards={renderStandards}/>],
    [prefix+'-setup']:()=>unit.frameworkContent?[...renderBlocks(unit.frameworkContent.intro),...guideBlocks(unit.frameworkContent,'React setup')]:guideBlocks(unit.sharedContent,'React composition'),
    [prefix+'-examples']:()=>unit.examples.map(example=>compactExample(example,links,unit.id)),
    [prefix+'-tokens']:()=>guideBlocks(unit.frameworkContent,'React tokens'),
    [prefix+'-configuration']:()=>guideSubsections(unit.frameworkContent,frameworkSections,prefix+'-configuration'),
    [prefix+'-guidelines']:()=>guideSubsections(unit.sharedContent,unit.sharedContent.sections.filter(section=>!['Native Web','Framework boundary','React composition',...(hasReactTokens?['Customization']:[])].includes(section.heading)).map(section=>section.heading),prefix+'-guidance'),
    [prefix+'-reference']:()=>[<Link key="api" href={required(productRoute(links,unit.id).api,unit.id+' API')}>{'View '+unit.title+' public React API'}</Link>],
  };
  return <div className="vf-docs-content-grid vf-docs-usage-guide-layout">
    {guideToc(sections)}
    <article className="vf-docs-article" {...{['data-vf-docs-react-'+unit.id]:''}}>
      {guideHeader(unit.sharedContent,'React · '+(category?.label??(unit.kind==='pattern'?'Patterns':'Components')),unit.standardReferences)}
      {sections.flatMap((section,index)=>{
        const part=guidePart(section,required(bodies[section.id],section.id+' article section')());
        return index===0?(hasStudio?[part,familyNavigation(links)]:[familyNavigation(links),part]):[part];
      })}
    </article>
  </div>;
}
export function chipUsage(chip: GuideUnit | null | undefined,links: DocsLinks) {
  if(!chip?.sharedContent||!chip.frameworkContent||!chip.examples?.length)return null;
  const exampleOrder=['basic','clickable','deletable','action-removal','links','custom-delete','selection','artwork','icon','appearance','sizes','multiline','array','removal'];
  const examples=[...chip.examples].sort((a,b)=>exampleOrder.indexOf(a.id.slice(a.id.indexOf('/')+1))-exampleOrder.indexOf(b.id.slice(b.id.indexOf('/')+1)));
  const topics=chip.sharedContent.sections.filter(section=>section.heading!=='Playground'&&examples.some(example=>example.documentationSection===section.heading));
  const setup={id:'react-chip-setup',heading:'Get started'},playground={id:'react-chip-playground',heading:'Playground'},related={id:'react-chip-related',heading:'Related components and API'};
  const sections=[setup,playground,...topics.map(section=>({id:'react-chip-'+slug(section.heading),heading:section.heading})),related];
  if(compactWorkspaceUnits.has('component:chip'))return compactUsageArticle(chip,links,sections,playground.id);
  return <div className="vf-docs-content-grid vf-docs-usage-guide-layout">
    {guideToc([playground,setup,...sections.slice(2)])}
    <Flow as="article" gap="2xl" className="vf-docs-article vf-docs-usage-guide" data-vf-docs-react-chip="">
      {guideHeader(chip.sharedContent,'React · Metadata and interaction',chip.standardReferences)}
      {guidePart(playground,[...guideBlocks(chip.sharedContent,'Playground'),<DocumentationStudio key="studio" links={links} title="Chip"/>])}
      {familyNavigation(links)}
      {guidePart(setup,guideBlocks(chip.frameworkContent,'React setup'))}
      {sections.slice(2,-1).map(section=>guidePart(section,[...guideBlocks(chip.sharedContent,section.heading),...examples.filter(example=>example.documentationSection===section.heading).map(example=>compactExample(example,links,'chip',section.heading))]))}
      {guidePart(related,[...guideBlocks(chip.sharedContent,'When to use'),...guideBlocks(chip.sharedContent,'Accessibility'),...guideBlocks(chip.sharedContent,'Boundaries'),<Link key="api" href={links.chip.api}>View Chip public React API</Link>])}
    </Flow>
  </div>;
}
function galleryExampleId(unit: GuideUnit,example: GuideExample,presentation: GalleryPresentation) {
  const slug=example.id.slice(unit.id.length+1);
  return presentation.legacyGroup==='typography'?presentation.anchorPrefix+'-'+unit.id+'-'+slug:presentation.anchorPrefix+'-example-'+slug;
}
function renderGalleryExample(unit: GalleryUnit,example: GalleryUnit['examples'][number]) {
  const presentation=unit.gallery,options=presentation.examples,slug=example.id.slice(unit.id.length+1),id=galleryExampleId(unit,example,presentation);
  const typography=presentation.legacyGroup==='typography',name=options.basicOwnerTitle&&slug==='basic'?unit.title:example.title,minRem=options.heights?.[slug]??options.minRem;
  const Host=typography?'section':'article';
  return <Host key={example.id} id={id} className="vf-docs-example" {...{['data-vf-docs-react-'+(presentation.legacyGroup??unit.id)+'-example']:example.id}} {...(typography?{'aria-labelledby':id+'-heading'}:{})}>
    <Flow as="header" direction="inline" wrap="wrap" gap="lg" align="start" justify="space-between" className="vf-docs-example-header">
      <div><Text as="h3" variant="heading-sm" {...(typography?{id:id+'-heading'}:{})}>{example.title}</Text><Text as="p">{example.description}</Text></div>
    </Flow>
    <ExampleFrame className="vf-docs-react-example-frame" title={'React '+name+(options.titleSuffix?' '+options.titleSuffix:'')+' example'} src={example.href}
      sandbox={unit.exampleFrame.forms?'allow-scripts allow-forms':'allow-scripts'} loading={slug===options.eager?'eager':'lazy'} {...(typography?{'data-vf-docs-example-id':example.id}:{})} {...(minRem!==undefined?{style:{minBlockSize:minRem+'rem'}}:{})}/>
    <ExampleSource source={example.source}/>
  </Host>;
}
export function renderGalleryGuide(unit: GalleryUnit,links: DocsLinks) {
  const presentation=unit.gallery,lead=presentation.examples.lead??[];
  const examples=[...lead.map(slug=>required(unit.examples.find(example=>example.id===unit.id+'/'+slug),unit.id+'/'+slug+' gallery example')),...unit.examples.filter(example=>!lead.includes(example.id.slice(unit.id.length+1)))];
  const ownerKey=unit.kind+':'+unit.id,compact=compactWorkspaceUnits.has(ownerKey),typography=presentation.legacyGroup==='typography';
  if(compact)return compactUsageArticle(unit,links,presentation.sections,required(presentation.sections.find(section=>section.role==='playground'),'gallery playground section').id,{attribute:'data-vf-docs-react-'+(presentation.legacyGroup??unit.id),attributeValue:typography?unit.id:'',attributes:{'data-vf-docs-gallery':ownerKey},gallery:presentation});
  const guideTopics=links.catalog.groups.flatMap(group=>group.items);
  const related=presentation.related.flatMap(entry=>{
    if(entry.unit==='library:icons')return [{href:links.icon.library,label:entry.label??'VyrnForge Icons'}];
    const topic=guideTopics.find(topic=>topic.unit===entry.unit);
    return topic?[{href:topic.href,label:entry.label??topicTitle(topic)}]:[];
  });
  const api=links.catalog.api.find(topic=>topic.unit===ownerKey);
  const apiLink=api?<Link href={api.href}>{presentation.apiLabel??'View '+unit.title+' public React API'}</Link>:null;
  const reference=related.length?[<Flow as="ul" gap="sm" className="vf-docs-related-links" key="related">{apiLink?<li key="api">{apiLink}</li>:null}{related.map(entry=><li key={entry.href}><Link href={entry.href}>{entry.label}</Link></li>)}</Flow>]:[apiLink];
  const parts: Record<GalleryPresentation['sections'][number]['role'],()=>readonly ReactNode[]>={
    playground:()=>[<DocumentationStudio key="studio" links={links} title={unit.title} explorer={compact} compact={compact} renderStandards={renderStandards}/>],
    setup:()=>[...presentation.setup.headings.flatMap(heading=>guideBlocks(unit.frameworkContent,heading)),...(presentation.setup.note?[<Text as="p" key="shared-setup">For shared styling and server-rendering setup, see <Link href={links.home}>React overview</Link>.</Text>]:[])],
    examples:()=>examples.map(example=>renderGalleryExample(unit,example)),
    guidance:()=>presentation.guidance.flatMap(group=>{
      const content=group.source==='shared'?unit.sharedContent:unit.frameworkContent;
      return group.anchorPrefix?guideSubsections(content,group.headings,group.anchorPrefix):group.headings.flatMap(heading=>guideBlocks(content,heading));
    }),
    reference:()=>reference,
  };
  return <div className="vf-docs-content-grid vf-docs-usage-guide-layout">
    {guideToc(presentation.sections,{label:unit.title,examples,getId:example=>galleryExampleId(unit,example,presentation)})}
    <Flow as="article" gap="2xl" className="vf-docs-article vf-docs-usage-guide" {...{['data-vf-docs-react-'+(presentation.legacyGroup??unit.id)]:typography?unit.id:''}} data-vf-docs-gallery={ownerKey}>
      {guideHeader(unit.sharedContent,'React · '+presentation.eyebrow,unit.standardReferences)}
      {presentation.sections.flatMap(section=>{
        const part=guidePart(section,parts[section.role](),typography&&section.role==='examples'?{'data-vf-docs-react-usage-gallery':unit.id}:{});
        return section.role==='playground'&&!compact?[part,familyNavigation(links)]:[part];
      })}
    </Flow>
  </div>;
}
