import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { CodeBlock } from '@vyrnforge/react/code';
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
import { buttonUsageGuide, buttonGroupUsage, toggleUsage, selectionGuide, appShellUsage, productUsageGuide, chipUsage, renderGalleryGuide } from './UsageGuides.tsx';
import { required } from './reference-model.ts';
import type { DocsLinks, PageData } from '../../app/page-model.ts';

function IconLibrary({links}:{links:DocsLinks}) {
  return <Flow as="article" gap="lg" className="vf-docs-article vf-docs-icon-library" data-vf-docs-react-icon-library="">
    <header className="vf-docs-component-header">
      <Text as="p" className="vf-docs-eyebrow" variant="overline">React · Icon Library</Text>
      <Text as="h1" variant="heading-lg">VyrnForge Icons</Text>
      <Text as="p" className="vf-docs-lede">Explore every implemented first-party icon in the optional VyrnForge catalog, inspect its actual artwork variants, and copy reusable React code.</Text>
    </header>
    <IconExplorer/>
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
const themeSample = [
  "import { ThemeScope, Text } from '@vyrnforge/react';",
  '', '<ThemeScope theme="dark">',
  '  <Text as="p" tone="primary">Accent</Text>',
  '  <Text as="p" tone="secondary">Muted</Text>',
  '  <Text as="p" tone="danger">Danger</Text>',
  '</ThemeScope>',
].join('\n');
function ReactOverview({links}:{links:DocsLinks}) {
  const foundationLinks=[
    [links.tokens,'Browse design tokens'],[links.themes,'Explore theming'],[links.builder,'Open Theme Studio'],
    [links.darkMode,'Preview light, dark and system'],[links.rtl,'Preview right-to-left layout'],[links.styling,'Learn styling and CSS'],
  ] as const;
  const componentLinks=[
    [links.guide,'React Button'],[links.api,'React Button API'],[links.toggle.guide,'React ToggleButton'],[links.toggle.api,'React ToggleButton API'],
    [links.layout,'React Layout'],[links.layoutApi,'React Layout API'],[links.divider.guide,'React Divider'],[links.divider.api,'React Divider API'],
    [links.list.guide,'React List'],[links.list.api,'React List API'],[links.icon.guide,'React Icon'],[links.icon.library,'VyrnForge Icons library'],
    [links.icon.api,'React Icon API'],[links.image.guide,'React Image'],[links.image.api,'React Image API'],[links.badge.guide,'React Badge'],
    [links.chip.guide,'React Chip'],[links.badge.api,'React Badge API'],[links.chip.api,'React Chip API'],[links.avatar.guide,'React Avatar'],[links.avatar.api,'React Avatar API'],
    ...(['text','code','kbd'] as const).flatMap(id=>[[links.typography[id].guide,'React '+id.charAt(0).toUpperCase()+id.slice(1)],[links.typography[id].api,'React '+id+' API']] as const),
  ] as const;
  return <article className="vf-docs-article">
    <header className="vf-docs-component-header">
      <Text as="h1" variant="heading-lg">VyrnForge React</Text>
      <Text as="p" className="vf-docs-lede" variant="body-lg">Runnable React examples for Button, ToggleButton, Layout, List, Divider, Text, Code, Kbd, Icon, Image and Avatar. All use the shared VyrnForge Web design foundation.</Text>
    </header>
    <section>
      <Text as="h2" variant="heading-md">Getting started</Text>
      <Text as="p">Import React components from their public entrypoints. Supported CSS-aware browser builds automatically include canonical Web component styles; server-rendered apps must also deliver extracted client CSS.</Text>
      <CodeBlock tabIndex={0}>{"import { Button } from '@vyrnforge/react/button';"}</CodeBlock>
      <Text as="p">Use the public React components with meaningful native HTML elements.</Text>
    </section>
    <section>
      <Text as="h2" variant="heading-md">Styling, SSR and hydration</Text>
      <Text as="p">React components share the canonical Web tokens and styles; they do not have a separate React theme. CSS-aware browser builds that resolve supported browser entrypoints can extract component CSS. The consuming app must ensure those styles reach the client HTML.</Text>
      <Text as="p">If your build does not extract component styles, load the public Web aggregate once at app startup:</Text>
      <CodeBlock tabIndex={0}>{"import '@vyrnforge/web/styles.css';"}</CodeBlock>
      <Text as="p">Node/SSR imports do not install client styles. Deliver the extracted or explicitly imported CSS alongside the server-rendered HTML before hydration. The optional Web reset is not loaded automatically.</Text>
    </section>
    <section>
      <Text as="h2" variant="heading-md">Semantic colors and themes</Text>
      <Text as="p">Use public theme-aware color roles instead of repeating CSS variable names. ThemeScope is an optional native DOM scope, not a provider.</Text>
      <CodeBlock tabIndex={0}>{themeSample}</CodeBlock>
      {foundationLinks.map(([href,label])=><Text as="p" key={href}><Link href={href}>{label}</Link></Text>)}
    </section>
    <section>
      <Text as="h2" variant="heading-md">React state and native semantics</Text>
      <Text as="p">React owns component state, event handlers, refs, effects and hydration. VyrnForge components preserve native HTML semantics and shared interaction contracts; consuming applications own data, actions, async feedback and routing. Avoid adding custom keyboard handlers for behavior native elements already provide.</Text>
    </section>
    <section>
      <Text as="h2" variant="heading-md">Components and APIs</Text>
      <ul>{componentLinks.map(([href,label])=><li key={label}><Link href={href}>{label}</Link></li>)}</ul>
    </section>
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
    case 'button-group':return buttonGroupUsage(buttonGroup,links);
    case 'toggle':return toggleUsage(toggle,links);
    case 'toggle-api':return toggleApi(toggle,links);
    case 'toggle-group':return toggleUsage(toggleGroup,links,true);
    case 'toggle-group-api':return toggleGroupApi(required(toggleGroup,'ToggleGroup API'),links);
    case 'icon-library':return <IconLibrary links={links}/>;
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
    case 'typography-api':return typographyApi(typography,links);
    case 'layout-api':return layoutApi(required(layout,'Layout API'),links);
    case 'api':return buttonApi(required(button,'Button API'),links);
    default:return buttonUsageGuide(button,links);
  }
}
