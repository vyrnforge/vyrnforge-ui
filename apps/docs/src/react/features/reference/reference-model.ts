import type { SpecializedApi } from './ApiGuides.tsx';
import type { GuideContent, GuideSectionLink } from './GuideLayout.tsx';

export interface GuideExample {
  id: string;
  title: string;
  description: string;
  source: string;
  documentationSection?: string | null;
}
export interface GuideUnit extends SpecializedApi {
  kind?: string;
  sharedContent: GuideContent;
  frameworkContent?: GuideContent | null;
  examples: readonly GuideExample[];
  guideOnly?: boolean;
  apiAvailable?: boolean;
}
export interface GalleryPresentation {
  anchorPrefix: string;
  legacyGroup?: string;
  eyebrow: string;
  sections: readonly (GuideSectionLink & {role: 'playground' | 'setup' | 'examples' | 'guidance' | 'reference'})[];
  examples: {lead?: readonly string[]; heights?: Record<string, number>; minRem?: number; basicOwnerTitle?: boolean; titleSuffix?: string; eager?: string};
  setup: {headings: readonly string[]; note?: boolean};
  guidance: readonly {source: string; headings: readonly string[]; anchorPrefix?: string}[];
  related: readonly {unit: string; label?: string}[];
  apiLabel?: string;
}
export interface GalleryUnit extends GuideUnit {
  kind: string;
  gallery: GalleryPresentation;
  exampleFrame: {forms?: boolean};
  examples: readonly (GuideExample & {href: string})[];
}
export interface ProductRoute { guide: string; api: string | null; exampleBase: string }
export function required<T>(value: T | null | undefined, description: string): T {
  if (value === null || value === undefined) throw new Error('Missing compiled documentation ' + description);
  return value;
}
export function productRoute(links: Readonly<Record<string, unknown>>, id: string): ProductRoute {
  const route = links[id];
  if (typeof route === 'object' && route !== null && 'guide' in route && typeof route.guide === 'string' &&
      'exampleBase' in route && typeof route.exampleBase === 'string' && 'api' in route &&
      (typeof route.api === 'string' || route.api === null)) {
    return {guide: route.guide, api: route.api, exampleBase: route.exampleBase};
  }
  throw new Error('Missing compiled product route: ' + id);
}
