import type { ReactNode } from 'react';
import { productRoute } from './reference-model.ts';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Code, CodeBlock } from '@vyrnforge/react/code';
import { Link } from '@vyrnforge/react/link';
import { evidenceDisclosure, type AccessibilityReferences } from './AccessibilityEvidence.tsx';
import { guideBlocks, type GuideContent } from './GuideLayout.tsx';

interface ApiProjection {
  id: string;
  title: string;
  publicEntrypoints: readonly string[];
  standardReferences?: AccessibilityReferences | null;
  sharedContent?: GuideContent | null;
}
export interface SpecializedApi extends ApiProjection {
  publicSource?: string;
  publicTypes?: string;
  publicToggleTypes?: string;
  publicIconTypes?: string;
  publicListTypes?: string;
  publicChipTypes?: string;
  publicBadgeTypes?: string;
  publicAvatarTypes?: string;
  publicImageTypes?: string;
  publicDividerTypes?: string;
  publicLayoutTypes?: string;
  publicButtonTypes?: string;
  publicStylesheet?: string | null;
  cssRecipeStyle?: string;
  apiOnly?: boolean;
}
interface GuideRoute { guide: string }
interface ApiLinks {
  home: string;
  guide: string;
  layout: string;
  typography: Record<string, GuideRoute>;
  selection: Record<string, GuideRoute>;
  toggle: GuideRoute;
  toggleGroup: GuideRoute;
  icon: GuideRoute;
  list: GuideRoute;
  chip: GuideRoute;
  badge: GuideRoute;
  avatar: GuideRoute;
  image: GuideRoute;
  divider: GuideRoute;
}
function apiHeader(unit: ApiProjection, title: string, description: ReactNode, lede = true) {
  return <header className="vf-docs-component-header">
    <Text as="h1" variant="heading-lg">{title}</Text>
    {evidenceDisclosure(unit.standardReferences)}
    {description ? <Text as="p" {...(lede ? {className:'vf-docs-lede'} : {})}>{description}</Text> : null}
  </header>;
}
function ApiEntries({ entries, stylesheet, flow = false }: { entries: readonly string[]; stylesheet?: string | undefined; flow?: boolean }) {
  const items = <>{entries.map(name => <li key={name}><Code>{name}</Code></li>)}{stylesheet ? <li><Code>{stylesheet}</Code></li> : null}</>;
  return flow ? <Flow as="ul" gap="sm">{items}</Flow> : <ul>{items}</ul>;
}
function ApiSection({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return <section aria-labelledby={id}><Text as="h2" variant="heading-md" id={id}>{title}</Text>{children}</section>;
}
function Source({ children }: {children: string | undefined}) { return <CodeBlock tabIndex={0}>{children}</CodeBlock>; }
function routeFor(routes: Record<string, GuideRoute>, id: string) {
  const route = routes[id];
  if (!route) throw new Error('Missing compiled API guide route for ' + id);
  return route.guide;
}

export function typographyApi(unit: SpecializedApi | null | undefined, links: ApiLinks) {
  if (!unit?.publicSource || !unit.publicEntrypoints?.length) return null;
  return <article className="vf-docs-article" data-vf-docs-react-api={unit.id}>
    {apiHeader(unit, unit.title + ' API', 'Public React entrypoints and real product-owned TypeScript source, not an invented prop table.')}
    <ApiSection id="react-typography-api-entrypoints" title="Public entrypoint">
      <ApiEntries entries={unit.publicEntrypoints} />
      <Text as="p">See <Link href={links.home}>React overview</Link> for shared stylesheet and server-rendering setup.</Text>
    </ApiSection>
    <ApiSection id="react-typography-api-types" title="Source-backed React types and exports">
      <Text as="p">The following source comes from the component-owned React public implementation.</Text><Source>{unit.publicSource}</Source>
    </ApiSection>
    <Link href={routeFor(links.typography,unit.id)}>{'View ' + unit.title + ' examples'}</Link>
  </article>;
}
export function selectionApi(unit: SpecializedApi, links: ApiLinks) {
  return <article className="vf-docs-article" data-vf-docs-react-api={unit.id}>
    {apiHeader(unit,unit.title+' API',unit.id === 'rating' ? 'Native radio choices or a non-interactive score with customizable IconDefinition artwork.' : 'Native input attributes and the forwarded HTMLInputElement ref.',false)}
    <ApiSection title="Public entrypoint"><ApiEntries entries={unit.publicEntrypoints} flow /><Text as="p">Canonical styling: <Code>{'@vyrnforge/web/styles/' + unit.id + '.css'}</Code></Text></ApiSection>
    <ApiSection title="Source-backed React props"><Source>{unit.publicTypes}</Source></ApiSection>
    <Link href={routeFor(links.selection,unit.id)}>{'View ' + unit.title + ' guide'}</Link>
  </article>;
}
export function toggleGroupApi(group: SpecializedApi, links: ApiLinks) {
  return <article className="vf-docs-article" data-vf-docs-react-api="toggle-group">
    {apiHeader(group,'ToggleGroup API','Named groups of native pressed buttons with single or multiple selection.')}
    <ApiSection title="Public entrypoint"><ApiEntries entries={group.publicEntrypoints} /><Text as="p">Canonical styling: <Code>@vyrnforge/web/styles/toggle-group.css</Code></Text></ApiSection>
    <ApiSection title="Source-backed React props"><Source>{group.publicTypes}</Source></ApiSection>
    <Link href={links.toggleGroup.guide}>View ToggleGroup guide</Link>
  </article>;
}
export function toggleApi(toggle: SpecializedApi | null | undefined, links: ApiLinks) {
  if (!toggle?.publicToggleTypes || !toggle.publicEntrypoints?.length) return null;
  return <article className="vf-docs-article" data-vf-docs-react-api="toggle-button">
    {apiHeader(toggle,'ToggleButton API','Native pressed button with controlled or uncontrolled state and shared Button sizes.')}
    <ApiSection id="react-toggle-api-entry" title="Public entrypoint"><ApiEntries entries={toggle.publicEntrypoints} /><Text as="p">Canonical styling: <Code>@vyrnforge/web/styles/toggle-button.css</Code></Text></ApiSection>
    <ApiSection id="react-toggle-api-props" title="Source-backed React props"><Source>{toggle.publicToggleTypes}</Source></ApiSection>
    <Link href={links.toggle.guide}>View ToggleButton examples</Link>
  </article>;
}
interface StandardApiPresentation { id: string; title: string; description: string; entryId: string; typesId: string; typesTitle: string; types: string | undefined; entryNote?: ReactNode; css?: {id: string; title: string; content: ReactNode}; guideHref: string; guideLabel: string }
function standardApi(unit: SpecializedApi | null | undefined, presentation: StandardApiPresentation) {
  if (!unit?.publicEntrypoints?.length || !presentation.types) return null;
  return <article className="vf-docs-article" data-vf-docs-react-api={presentation.id}>
    {apiHeader(unit,presentation.title,presentation.description)}
    <ApiSection id={presentation.entryId} title="Public entrypoint">
      <ApiEntries entries={unit.publicEntrypoints} />{presentation.entryNote ? <Text as="p">{presentation.entryNote}</Text> : null}
    </ApiSection>
    <ApiSection id={presentation.typesId} title={presentation.typesTitle}><Source>{presentation.types}</Source></ApiSection>
    {presentation.css ? <ApiSection id={presentation.css.id} title={presentation.css.title}>{presentation.css.content}</ApiSection> : null}
    <Text as="p"><Link href={presentation.guideHref}>{presentation.guideLabel}</Link></Text>
  </article>;
}
export function iconApi(unit: SpecializedApi | null | undefined, links: ApiLinks) {
  return standardApi(unit,{id:'icon',title:'Icon API',description:'Public Icon and SvgIcon props and types from the checked-in React implementation.',
    entryId:'react-icon-api-entrypoints',typesId:'react-icon-api-types',typesTitle:'Source-backed React types and props',types:unit?.publicIconTypes,
    entryNote:'Load the canonical Web stylesheet through your consuming application build.',
    css:{id:'react-icon-api-css',title:'Shared CSS',content:<Code>@vyrnforge/web/styles/icon.css</Code>},
    guideHref:links.icon.guide,guideLabel:'View Icon examples'});
}
export function listApi(unit: SpecializedApi | null | undefined, links: ApiLinks) {
  return standardApi(unit,{id:'list',title:'List API',description:'Native ordered and unordered List hosts, rich ListItem composition, and documented presentation axes.',
    entryId:'react-list-api-entrypoints',typesId:'react-list-api-types',typesTitle:'Source-backed React types and props',types:unit?.publicListTypes,
    entryNote:<>Shared styling: <Code>@vyrnforge/web/styles/list.css</Code></>,guideHref:links.list.guide,guideLabel:'View List composition examples'});
}
export function chipApi(unit: SpecializedApi | null | undefined, links: ApiLinks) {
  return standardApi(unit,{id:'chip',title:'Chip API',description:'Source-backed React Chip props and native action refs.',
    entryId:'react-chip-api-entrypoints',typesId:'react-chip-api-types',typesTitle:'Source-backed React types and props',types:unit?.publicChipTypes,
    entryNote:'Load shared styles from @vyrnforge/web/styles/chip.css.',guideHref:links.chip.guide,guideLabel:'View Chip examples'});
}
export function badgeApi(unit: SpecializedApi | null | undefined, links: ApiLinks) {
  return standardApi(unit,{id:'badge',title:'Badge API',description:'Source-backed React Badge types for anchored count and dot indicators.',
    entryId:'react-badge-api-entrypoints',typesId:'react-badge-api-types',typesTitle:'Source-backed React types and props',types:unit?.publicBadgeTypes,
    entryNote:'Load shared styles from @vyrnforge/web/styles/badge.css.',guideHref:links.badge.guide,guideLabel:'View Badge examples'});
}
export function avatarApi(unit: SpecializedApi | null | undefined, links: ApiLinks) {
  return standardApi(unit,{id:'avatar',title:'Avatar API',description:'Public React Avatar and AvatarGroup types for appearances, fallback, grouping and overflow.',
    entryId:'react-avatar-api-entrypoints',typesId:'react-avatar-api-types',typesTitle:'Source-backed React types and props',types:unit?.publicAvatarTypes,
    entryNote:'Load shared Avatar styles from @vyrnforge/web/styles/avatar.css.',guideHref:links.avatar.guide,guideLabel:'View Avatar and AvatarGroup examples'});
}
export function imageApi(unit: SpecializedApi | null | undefined, links: ApiLinks) {
  return standardApi(unit,{id:'image',title:'Image API',description:'Public native image attributes and ref-forwarding props from the React Image source.',
    entryId:'react-image-api-entrypoints',typesId:'react-image-api-types',typesTitle:'Source-backed React types and props',types:unit?.publicImageTypes,
    entryNote:'Import the component and deliver canonical Web CSS through your app.',
    css:{id:'react-image-api-css',title:'Shared CSS',content:<Code>@vyrnforge/web/styles/image.css</Code>},guideHref:links.image.guide,guideLabel:'View Image examples'});
}
export function dividerApi(unit: SpecializedApi | null | undefined, links: ApiLinks) {
  return standardApi(unit,{id:'divider',title:'Divider API',description:'A visual horizontal or vertical line, with optional readable text and logical alignment.',
    entryId:'react-divider-api-exports',typesId:'react-divider-api-types',typesTitle:'Source-backed React props',types:unit?.publicDividerTypes,
    css:{id:'react-divider-api-css',title:'Shared CSS and hooks',content:<><Code>@vyrnforge/web/styles/divider.css</Code>{guideBlocks(unit?.sharedContent,'Horizontal and vertical')}{guideBlocks(unit?.sharedContent,'Text and alignment')}{guideBlocks(unit?.sharedContent,'Vertical label direction')}</>},
    guideHref:links.divider.guide,guideLabel:'View Divider examples'});
}
export function productApiGuide(unit: SpecializedApi, links: Readonly<Record<string, unknown>>) {
  return <article className="vf-docs-article" data-vf-docs-react-api={unit.id}>
    {apiHeader(unit,unit.title+' API',unit.apiOnly ? 'Public React API is available. An interactive guide has not yet been rendered for this component or pattern.' : null)}
    <ApiSection title={unit.publicStylesheet ? 'Public entrypoint and shared stylesheet' : 'Public entrypoint'}><ApiEntries entries={unit.publicEntrypoints} stylesheet={unit.publicStylesheet ?? undefined} /></ApiSection>
    <ApiSection title="React source and public types"><Source>{unit.publicTypes}</Source></ApiSection>
    {unit.apiOnly ? null : <Link href={productRoute(links,unit.id).guide}>{'View '+unit.title+' examples'}</Link>}
  </article>;
}
export function layoutApi(unit: Omit<SpecializedApi,'title'>, links: ApiLinks) {
  return <article className="vf-docs-article" data-vf-docs-react-api="layout">
    {apiHeader({...unit,title:'Flow & AutoGrid'},'Flow & AutoGrid API','Real React components using the canonical Web CSS, with native semantic hosts and forwarded refs.')}
    <ApiSection id="react-layout-api-exports" title="Public entrypoint and CSS"><ApiEntries entries={unit.publicEntrypoints} stylesheet={unit.cssRecipeStyle} /></ApiSection>
    <ApiSection id="react-layout-api-types" title="Public TypeScript props"><Text as="p">These declarations are derived from the checked-in React Layout implementation. Flow and AutoGrid accept as for native semantic HTML, ordinary attributes and host refs.</Text><Source>{unit.publicLayoutTypes}</Source></ApiSection>
    <ApiSection id="react-layout-api-css" title="CSS attributes and spacing">{guideBlocks(unit.sharedContent,'Attributes and spacing')}</ApiSection>
    <Text as="p"><Link href={links.layout}>View Layout examples</Link></Text>
  </article>;
}
export function buttonApi(unit: SpecializedApi, links: ApiLinks) {
  return <article className="vf-docs-article" data-vf-docs-react-api="button">
    {apiHeader(unit,'Button API','Public React entrypoints are derived from the Product Graph; other APIs are not inferred.')}
    <ApiSection title="Public entrypoints"><ApiEntries entries={unit.publicEntrypoints} /></ApiSection>
    <ApiSection id="react-public-types" title="Public TypeScript types"><Text as="p">The following declarations are read from the checked-in React Button source. ButtonProps extends React native button attributes, and its ref targets HTMLButtonElement.</Text><Source>{unit.publicButtonTypes}</Source></ApiSection>
    <Text as="p"><Link href={links.guide}>View Button examples</Link></Text>
  </article>;
}
