import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { ReactOverview } from './ReactOverview.tsx';
import { ReferenceCatalog } from './ReferenceCatalog.tsx';
import { Link } from '@vyrnforge/react/link';
import { TokensGuide } from '../foundations/TokensGuide.tsx';
import { StylingGuide } from '../foundations/StylingGuide.tsx';
import { ThemingGuide } from '../foundations/ThemingGuide.tsx';
import { ColorGuide } from '../customization/ColorGuide.tsx';
import { DarkModeGuide } from '../customization/DarkModeGuide.tsx';
import { RtlGuide } from '../customization/RtlGuide.tsx';
import { ThemeBuilder } from '../theme-studio/ThemeBuilder.tsx';
import { IconExplorer } from '../icons/IconExplorer.tsx';
import { OverlayUtility } from '../utilities/overlay/OverlayUtility.tsx';
import { MotionUtility } from '../utilities/motion/MotionUtility.tsx';
import { StudioPage } from '../developer-studio/StudioPage.tsx';
import { typographyApi, selectionApi, toggleGroupApi, toggleApi, iconApi, listApi, productApiGuide, chipApi, badgeApi, avatarApi, imageApi, dividerApi, layoutApi, buttonApi } from './ApiGuides.tsx';
import { buttonUsageGuide, buttonGroupUsage, toggleUsage, selectionGuide, appShellUsage, productUsageGuide, chipUsage, renderGalleryGuide, typographyUsage } from './UsageGuides.tsx';
import { required } from './reference-model.ts';
import type { DocsLinks, PageData } from '../../app/page-model.ts';

function IconLibrary({ links, entries }: { links: DocsLinks; entries: NonNullable<PageData['iconEntries']> }) {
  return <Flow as="article" gap="lg" className="vf-docs-article vf-docs-icon-library" data-vf-docs-react-icon-library="">
    <header className="vf-docs-component-header">
      <Text as="p" className="vf-docs-eyebrow" variant="overline">React · Icon Library</Text>
      <Text as="h1" variant="heading-lg">VyrnForge Icons</Text>
      <Text as="p" className="vf-docs-lede">Explore every implemented first-party icon in the optional VyrnForge catalog, inspect its actual artwork variants, and copy reusable React code.</Text>
    </header>
    <IconExplorer entries={entries} />
    <Flow as="section" gap="sm" aria-labelledby="react-icon-library-resources">
      <Text as="h2" variant="heading-md" id="react-icon-library-resources">Usage and public API</Text>
      <Text as="p">Icons render artwork and do not handle clicks, focus or keyboard actions. Use the Icon usage guide for custom SVG definitions, standalone accessible labels, and icon-only controls.</Text>
      <ul><li><Link href={links.icon.guide}>Icon usage guide</Link></li><li><Link href={links.icon.api}>Icon public React API</Link></li></ul>
    </Flow>
  </Flow>;
}
function UnavailableGuide({links,requestedTopic}:{links:DocsLinks;requestedTopic:string|null|undefined}) {
  return <article className="vf-docs-article" data-vf-docs-react-unavailable="">
    <header className="vf-docs-component-header">
      <Text as="h1" variant="heading-lg">React documentation unavailable</Text>
      <Text as="p" className="vf-docs-lede">The React documentation view for <Text as="strong" variant="label-md">{requestedTopic??'this topic'}</Text> is not part of the currently documented React routes. This does not claim the React package lacks that capability.</Text>
    </header>
    <Text as="p"><Link href={links.native}>Return to Native Web topic</Link></Text>
    <Text as="p"><Link href={links.guide}>Browse React Button</Link></Text>
    <Text as="p"><Link href={links.layout}>Browse React Layout</Link></Text>
  </article>;
}
/** Dispatch only compiler-admitted pages. The route payload is the single input. */
export function ReferenceContent({page}:{page:PageData}) {
  const {view,links,button,toggle,buttonGroup,toggleGroup,layout,typography,icon,image,avatar,divider,badge,chip,list,overlayGuide,motionGuide,requestedTopic,selection,productGuide,gallery}=page;
  if(view==='developer-studio')return <StudioPage links={links}/>;
  if(gallery)return renderGalleryGuide(gallery,links);
  if(selection)return view.endsWith('-api')?selectionApi(selection,links):selectionGuide(selection,links);
  switch(view){
    case 'unavailable':return <UnavailableGuide links={links} requestedTopic={requestedTopic}/>;
    case 'tokens':return <TokensGuide links={links}/>;
    case 'color':return <ColorGuide links={links}/>;
    case 'builder':return <ThemeBuilder links={links}/>;
    case 'dark-mode':return <DarkModeGuide links={links}/>;
    case 'rtl':return <RtlGuide links={links}/>;
    case 'themes':return <ThemingGuide links={links}/>;
    case 'styling':return <StylingGuide links={links}/>;
    case 'overlay':return <OverlayUtility guide={required(overlayGuide,'overlay guide')} links={links}/>;
    case 'motion':return <MotionUtility guide={required(motionGuide,'motion guide')} links={links}/>;
    case 'home':return <ReactOverview links={links}/>;
    case 'catalog-components':case 'catalog-patterns':case 'catalog-component-api':case 'catalog-pattern-api':return <ReferenceCatalog links={links} view={view}/>;
    case 'button-group':return buttonGroupUsage(buttonGroup,links);
    case 'toggle':return toggleUsage(toggle,links);
    case 'toggle-api':return toggleApi(toggle,links);
    case 'toggle-group':return toggleUsage(toggleGroup,links,true);
    case 'toggle-group-api':return toggleGroupApi(required(toggleGroup,'ToggleGroup API'),links);
    case 'icon':return productUsageGuide(required(icon,'Icon guide'),links);
    case 'icon-library':return <IconLibrary links={links} entries={required(page.iconEntries, 'Icon catalog')} />;
    case 'icon-api':return iconApi(icon,links);
    case 'divider-api':return dividerApi(divider,links);
    case 'list-api':return listApi(list,links);
  }
  if(view==='app-shell'&&productGuide)return appShellUsage(productGuide,links);
  if(productGuide)return view.endsWith('-api')?productApiGuide(productGuide,links):productUsageGuide(productGuide,links);
  switch(view){
    case 'image':return productUsageGuide(required(image,'Image guide'),links);
    case 'avatar':return productUsageGuide(required(avatar,'Avatar guide'),links);
    case 'chip':return chipUsage(chip,links);
    case 'chip-api':return chipApi(chip,links);
    case 'badge-api':return badgeApi(badge,links);
    case 'avatar-api':return avatarApi(avatar,links);
    case 'image-api':return imageApi(image,links);
    case 'typography':return typographyUsage(required(typography,'Typography guide'),links);
    case 'typography-api':return typographyApi(typography,links);
    case 'layout-api':return layoutApi(required(layout,'Layout API'),links);
    case 'api':return buttonApi(required(button,'Button API'),links);
    default:return buttonUsageGuide(button,links);
  }
}
