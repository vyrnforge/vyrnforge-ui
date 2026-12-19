import type { AccessibilityReferences } from '../reference/AccessibilityEvidence.tsx';
import type { ComponentType, ReactNode } from 'react';
import type { MeasurementModel } from './measurements/types.ts';
import type { ComponentInsightsModel } from './components/ComponentInsightsPanel.tsx';
import type { Configuration, Field, Preset, Value } from '../../../../playground-config.mjs';

export type StudioFieldRule = Pick<Field, 'available' | 'minFor' | 'maxFor' | 'stepFor' | 'normalizeNumber' | 'hideWhenUnavailable' | 'normalizeItems'> & {
  itemRules?: Record<string, Pick<Field, 'available' | 'minFor' | 'maxFor' | 'stepFor' | 'normalizeNumber' | 'hideWhenUnavailable'>>;
};
export interface StudioConfiguration {
  fields: readonly Field[];
  presets?: readonly Preset[];
  sections?: readonly { label: string; keys: readonly string[] }[];
}
export interface StudioRecipeModel {
  unit: string;
  recipeInput?: unknown;
  configuration?: StudioConfiguration | undefined;
}

/** Typed boundary to the existing recipe registry; no second registry. */
export interface StudioAdapter {
  fields: readonly Field[];
  configurationRules?: Record<string, StudioFieldRule> | undefined;
  presets?: readonly Preset[] | undefined;
  measurementPreset?: Preset | undefined;
  compactPresets?: boolean;
  studio?: boolean | undefined;
  pinnedWorkspace?: boolean;
  /** A real public owner's additional presentation, selected by the shared capability rail. */
  railPresentation?: { field: string; value: string; id: string; presetLabel: string; initialValues?: Preset['values']; purpose: string; previewTitle?: string };
  /** Passive specimens do not expose a fictional event feed. */
  previewEvents?: boolean;
  canvas?: 'wide' | undefined;
  companionSource?: string | undefined;
  sections?: readonly { label: string; keys: readonly string[] }[] | undefined;
  Preview: ComponentType<{ config: Configuration; previewDirection?: 'ltr' | 'rtl'; update: (key: string, value: Value) => void; report?: ((name: string, payload?: Record<string, unknown>) => void) | undefined }>;
  source: (config: Configuration) => string;
  /** Compact recipes can leave interactive value editing to the live specimen. */
  previewOwnedFields?: readonly string[];
  /** Do not log internal field writes when the recipe reports the public callback. */
  reportsValueChanges?: boolean;
  /** A composition can differ from the measured single-component anatomy. */
  measurementAvailable?: (config: Configuration) => boolean;
  measurementZoom?: string | undefined;
  measurementControls?: (config: Configuration) => readonly string[];
  measurementToggles?: (config: Configuration) => readonly { key: string; on: Value; off: Value; accessibleLabel: string; label: string }[];
}
export interface ComponentRelation { target: string; label: string; ports: readonly string[] }
export interface StudioApiRow { owner: string; name: string; type: string; requirement: string; description?: string; }
export type StudioGuideBlock = { type: 'paragraph' | 'code'; text: string; language?: string } | { type: 'list'; items: readonly string[] };
export interface StudioGuideSection { heading: string; blocks: readonly StudioGuideBlock[]; }
export interface StudioReference {
  insights?: ComponentInsightsModel | null;
  entrypoints: readonly string[];
  publicTypes?: string;
  apiRows?: readonly StudioApiRow[];
  apiHref: string | null;
  stylesheet: string | null;
  standards?: AccessibilityReferences | null;
  guidance?: readonly StudioGuideSection[];
  examples?: readonly { id: string; title: string; href: string; description?: string; source?: string; styleSource?: string }[];
  unpublishedExamples?: readonly { id: string; title: string }[];
  composition?: { intro: readonly StudioGuideBlock[]; sections: readonly StudioGuideSection[]; hooks: readonly string[] };
  related?: readonly { unit: string; title: string; reference: StudioReference }[];
}
export type RenderStandards = (references: AccessibilityReferences | null | undefined) => ReactNode;

export interface StudioProps {
  adapter: StudioAdapter;
  title: string;
  measurements?: MeasurementModel | null | undefined;
  componentRelations?: readonly ComponentRelation[] | null | undefined;
  relatedLinks?: Record<string, string> | undefined;
  previewFirst?: boolean | undefined;
  developerStudio?: boolean | undefined;
  compact?: boolean | undefined;
  reference?: StudioReference | undefined;
  renderStandards?: RenderStandards | undefined;
  initialPreset?: Preset | undefined;
  /** Fields controlled by a higher-level capability selection, never by the inspector. */
  ownedFields?: readonly string[] | undefined;
}
export interface StudioMember extends StudioRecipeModel {
  title: string;
  purpose: string;
  href: string;
  examples: readonly { id: string; title: string; href: string; source: string; standalone?: boolean; referenceOwner?: string }[];
  exampleFrame?: { forms?: boolean; size?: string };
  reference?: StudioReference;
  measurements?: MeasurementModel | null;
  componentRelations?: readonly ComponentRelation[] | null;
}
export interface StudioPageModel {
  current: StudioMember;
  family?: { label: string; description?: string; members: readonly StudioMember[] } | null;
}
