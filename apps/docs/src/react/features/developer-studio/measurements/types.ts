export interface Box { x: number; y: number; width: number; height: number }
export interface Size { width: number; height: number }
export interface Sides { top: number; right: number; bottom: number; left: number }
export type Layer = 'padding' | 'margin' | 'gap' | 'border' | 'dimensions' | 'content' | 'focus';
export type Layers = Record<Layer, boolean>;
export interface StyleProperty { property: string; label: string; tokens: readonly string[] }
export interface StyleGroupModel { group: string; properties: readonly StyleProperty[] }
export interface FocusRule { declarations: { outline: string; 'outline-offset': string } }
export interface MeasurementModel {
  unit: string;
  rootSelector: string;
  parts: readonly { id: string; label: string; target?: { scope?: string; surface?: string; selector: string; repeat?: boolean }; tokens?: readonly string[] }[];
  styles: readonly StyleGroupModel[];
  focusRule?: FocusRule | null;
  overview?: readonly OverviewNote[];
  stateSelector?: string;
  loadingPseudo?: string;
  content?: string;
  capture?: string;
}
export interface Snapshot {
  width: number; height: number; scale: number; available: number;
  root: Box; stage: Size; specimen: Size | null; topLayer: boolean;
  neighbors: readonly Box[]; padding: Sides; border: Sides; margin: Sides;
  icon: Box | null; labels: readonly Box[]; label: Box | null; gap: Box | null;
  layoutGaps: readonly (Box & { distance: number })[];
  properties: Record<string, string>; tokens: Record<string, string>;
  states: readonly string[]; focusColor: string; canvasBackground: string; canvasForeground: string;
  busySize: { width: string; height: string } | null;
}
export interface OverviewNote {
  id: string; kind: 'box' | 'content' | 'padding' | 'gap' | 'focus' | 'travel' | 'indicator' | 'pseudo-box' | 'viewport' | 'offset';
  part: string; label: string; lane: 'above' | 'below';
  match?: 'checked' | 'selected'; relatedPart?: string; pseudo?: '::before' | '::after';
}
export type Insets = [number, number, number, number];
export type Shape = Record<string, string>;
export interface Fact extends OverviewNote {
  value: string; rect: Box | null;
  topLayer?: boolean; highlight?: string; shape?: Shape | null; scale?: number;
  outer?: Box; content?: Box; padding?: Insets; border?: Insets;
  gaps?: readonly (Box & { distance: number })[]; thumb?: Box; range?: Box; offset?: number;
}
export interface PartBox { key: string; label: string; available: boolean; box?: Box | null; topLayer?: boolean; modal?: boolean }
export interface TokenReference { label: string; tokens: readonly { name: string; value: string }[] }
export interface Inspection {
  rootSnapshot: Snapshot | null; measured: Snapshot | null; selectedPart: string; parts: readonly PartBox[];
  surfaceRoom: number; overview: readonly Fact[]; tokenReferences: readonly TokenReference[];
  lastOpen: { snapshot: Snapshot; overview: readonly Fact[]; tokenReferences: readonly TokenReference[] } | null;
  canvasBackground?: string | undefined; canvasForeground?: string | undefined;
}
