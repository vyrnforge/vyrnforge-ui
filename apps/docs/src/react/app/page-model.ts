import type { LearningGuideModel } from '../features/reference/LearningGuide.tsx';
import type { SpecializedApi } from '../features/reference/ApiGuides.tsx';
import type { GuideUnit, GalleryUnit, ProductRoute } from '../features/reference/reference-model.ts';
import type { StudioPageModel } from '../features/developer-studio/model.ts';
import type { ReviewDestination } from '../features/developer-studio/StudioPage.tsx';
import type { UtilityGuide } from '../features/utilities/guide-model.ts';
// Typed projection of the compiler-owned catalog and route data.
export interface Topic { unit: string; title: string; href: string; keywords: string; pageKind?: string; apiOnly?: boolean }
export interface FamilyMember { href: string; title: string; pageKind: string }
import type { ComponentInsightsModel } from '../features/developer-studio/components/ComponentInsightsPanel.tsx';
interface ExampleRoutes { guide: string; api: string | null; examples: Record<string,string> }
interface SpecializedRoute extends ProductRoute { api: string }
export interface DocsLinks {
  [key: string]: unknown;
  learningHref?: string | null;
  catalogIndex: { components:string; patterns:string; componentApi:string; patternApi:string };
  reactPackage?: { name: string; version: string; private: boolean; reactPeer: string; reactDomPeer: string };
  studioPage?: StudioPageModel | null;
  studioReview?: readonly ReviewDestination[];
  componentRelationLinks?: Record<string,string>;
  componentFamilyId?: string | null;
  componentFamilyLabel?: string | null;
  componentFamily?: readonly {unit: string; title: string; purpose: string; href: string; current?: boolean; pageKind?: string}[];
  themePropertyContracts?: Readonly<Record<string,{tokens:readonly {name:string;category:string}[]}>>;
  overlayComponentSource: Record<string,string>;
  motionButton: string; api: string; layoutApi: string;
  buttonExamples: Record<string,string>;
  buttonGroup: Pick<ExampleRoutes,'guide'|'examples'>;
  toggle: ExampleRoutes & {api:string}; toggleGroup: ExampleRoutes & {api:string};
  selection: Record<string,ExampleRoutes>;
  typography: Record<'text'|'code'|'kbd',ExampleRoutes & {api:string}> & Record<string,ExampleRoutes>;
  image: SpecializedRoute; avatar: SpecializedRoute; list: SpecializedRoute; badge: SpecializedRoute; chip: SpecializedRoute; divider: SpecializedRoute;
  componentInsights?: ComponentInsightsModel | null;
  home: string; self: string; native: string; channel: string; tokens: string; insights: string;
  themes: string; color: string; builder: string; darkMode: string; rtl: string; styling: string;
  overlay: string; motion: string; guide: string; layout: string;
  icon: SpecializedRoute & {library: string};
  catalog: { groups: { label: string; items: Topic[] }[]; api: Topic[] };
  familyDiscovery?: { canonical: FamilyMember; children: FamilyMember[] }[];
}
export interface PageData {
  view: string; links: DocsLinks;
  learningGuide?: LearningGuideModel;
  button?: GuideUnit | null; toggle?: GuideUnit | null; buttonGroup?: GuideUnit | null; toggleGroup?: GuideUnit | null;
  layout?: Omit<SpecializedApi,'title'> | null; typography?: SpecializedApi | null; icon?: SpecializedApi | null;
  image?: GuideUnit | null; avatar?: GuideUnit | null; divider?: SpecializedApi | null; badge?: SpecializedApi | null;
  chip?: GuideUnit | null; list?: SpecializedApi | null;
  overlayGuide?: UtilityGuide | null; motionGuide?: UtilityGuide | null; requestedTopic?: string | null;
  selection?: GuideUnit | null;
  productGuide?: (GuideUnit & {kind: string}) | null;
  gallery?: GalleryUnit | null;
}
export interface RoutePayload { build: string; page: PageData; title: string; description: string; styles: string[] }
