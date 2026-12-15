// The compiled catalog remains authoritative. Legacy guide payloads are opaque
// to the application shell and consumed only by their existing renderers.
export interface Topic { unit: string; title: string; href: string; keywords: string; pageKind?: string; apiOnly?: boolean }
export interface FamilyMember { href: string; title: string; pageKind: string }
import type { ComponentInsightsModel } from '../features/developer-studio/components/ComponentInsightsPanel.tsx';
export interface DocsLinks {
  componentInsights?: ComponentInsightsModel | null;
  home: string; self: string; native: string; channel: string; tokens: string; insights: string;
  themes: string; color: string; builder: string; darkMode: string; rtl: string; styling: string;
  overlay: string; motion: string; guide: string; layout: string;
  icon: { library: string };
  catalog: { groups: { label: string; items: Topic[] }[]; api: Topic[] };
  familyDiscovery?: { canonical: FamilyMember; children: FamilyMember[] }[];
}
export interface PageData {
  view: string; links: DocsLinks;
  button?: unknown; toggle?: unknown; buttonGroup?: unknown; toggleGroup?: unknown;
  layout?: unknown; typography?: unknown; icon?: unknown; image?: unknown;
  avatar?: unknown; divider?: unknown; badge?: unknown; chip?: unknown; list?: unknown;
  overlayGuide?: unknown; motionGuide?: unknown; requestedTopic?: unknown;
  selection?: { id: string; guideOnly?: boolean } | null;
  productGuide?: { id: string; kind: string } | null;
  gallery?: { id: string; kind: string } | null;
}
export interface RoutePayload { build: string; page: PageData; title: string; description: string; styles: string[] }
