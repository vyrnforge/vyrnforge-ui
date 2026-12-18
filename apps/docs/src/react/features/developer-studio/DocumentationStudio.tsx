import { useEffect, useState } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { reviewUnits, compactWorkspaceUnits } from './review-admission.mjs';
import { hasStudioRecipe, resolveStudioAdapter } from './recipe-registry.ts';
import { DeveloperStudio } from './DeveloperStudio.tsx';
import { CapabilityExplorer } from './components/CapabilityExplorer.tsx';
import { PatternExample } from './components/PatternExample.tsx';
import { EnvironmentProvider } from './state/EnvironmentProvider.tsx';
import { useCapabilitySelection } from './state/workspace.ts';
import type { StudioAdapter, StudioMember, StudioPageModel, RenderStandards } from './model.ts';
import type { Preset } from '../../../../playground-config.mjs';

function admitted(member: StudioMember) { return hasStudioRecipe(member.unit) || member.examples.length > 0; }
function previewTitle(member: StudioMember, fallback = member.title) {
  if (member.unit === 'component:number-field') return 'NumberField';
  if (member.unit === 'component:text-field') return 'TextField';
  if (member.unit === 'component:side-nav') return 'SideNav';
  if (member.unit === 'component:toggle-button') return 'ToggleButton';
  if (member.unit === 'component:toggle-group') return 'ToggleGroup';
  return fallback;
}
function adapterFor(member: StudioMember): StudioAdapter | null {
  // Existing compiled model + executable registry remain the sole source of recipes.
  return resolveStudioAdapter(member);
}
interface FamilyProps {
  members: readonly StudioMember[]; familyLabel: string; relatedLinks?: Record<string, string> | undefined;
  explorer: boolean; developerStudio: boolean; initialUnit?: string | undefined; currentUnit: string; compact?: boolean | undefined; renderStandards?: RenderStandards | undefined;
}
function ComponentFamilyStudio({ members, familyLabel, relatedLinks, explorer, developerStudio, initialUnit, currentUnit, compact, renderStandards }: FamilyProps) {
  const available = members.filter(admitted);
  const { active, select, ready } = useCapabilitySelection(available, initialUnit);
  const [launch, setLaunch] = useState<{ revision: number; preset?: Preset }>({ revision: 0 });
  if (!active) return null;
  const adapter = adapterFor(active);
  const rail = Boolean(compact && developerStudio && explorer);
  // Presentations belong to their real public owner. The shared rail and
  // reset baseline work for FAB and AvatarGroup alike.
  const presentations = rail ? available.flatMap(member => {
    const ownerAdapter = member === active ? adapter : adapterFor(member);
    const entry = ownerAdapter?.railPresentation;
    const preset = entry?.initialValues ? { label: entry.presetLabel, values: entry.initialValues } : entry && ownerAdapter?.presets?.find(candidate =>
      candidate.kind === 'presentation' && candidate.label === entry.presetLabel && candidate.values[entry.field] === entry.value);
    return entry && preset ? [{...entry,unit:member.unit,preset}] : [];
  }) : [];
  const activePresentation = presentations.find(entry => entry.unit === active.unit && launch.preset?.values[entry.field] === entry.value);
  const selectMember = (unit: string) => {
    if (active.unit === unit && !activePresentation) return;
    setLaunch(old => ({ revision: old.revision + 1 }));
    select(unit);
  };
  const presentationShortcuts = presentations.map(entry => ({id:entry.id,label:entry.preset.label,unit:entry.unit,purpose:entry.purpose,
    active:activePresentation?.id === entry.id, select:() => {
      if (activePresentation?.id === entry.id) return;
      setLaunch(old => ({revision:old.revision+1,preset:entry.preset}));
      select(entry.unit);
    }}));
  const ownedFields = presentations.filter(entry=>entry.unit===active.unit).map(entry=>entry.field);
  return <EnvironmentProvider studio><Flow gap="md" data-vf-docs-family-studio="" data-vf-docs-family-rail={rail ? '' : undefined}>
    <CapabilityExplorer members={available} active={active} currentUnit={currentUnit} familyLabel={familyLabel} explorer={explorer} ready={ready} select={selectMember} rail={rail} presentationShortcuts={presentationShortcuts} />
    {adapter ? <DeveloperStudio key={active.unit + ':' + launch.revision} adapter={adapter} title={activePresentation?.previewTitle ?? previewTitle(active)} measurements={active.measurements}
      componentRelations={active.componentRelations} relatedLinks={relatedLinks} previewFirst={explorer} developerStudio={developerStudio} compact={compact}
      reference={active.reference} renderStandards={renderStandards} initialPreset={launch.preset}
      ownedFields={ownedFields} />
      : <PatternExample key={active.unit} member={active} ready={ready} compact={compact} renderStandards={renderStandards} />}
  </Flow></EnvironmentProvider>;
}

export function hasDocumentationStudio(model?: StudioPageModel | null) {
  return Boolean(model && (hasStudioRecipe(model.current.unit) || (model.family?.members.filter(admitted).length ?? 0) > 1));
}
interface DocumentationStudioProps {
  links: { studioPage?: StudioPageModel | null; componentRelationLinks?: Record<string, string> };
  title?: string;
  explorer?: boolean;
  standalone?: boolean;
  compact?: boolean;
  renderStandards?: RenderStandards;
}
export function DocumentationStudio({ links, title, explorer = false, standalone = false, compact = false, renderStandards }: DocumentationStudioProps) {
  const model = links.studioPage;
  const [review, setReview] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReview(new URLSearchParams(window.location.search).get('studio') === 'developer');
    setReady(true);
  }, []);
  if (!model) return null;
  const developerStudio = (compact && compactWorkspaceUnits.has(model.current.unit)) || ((standalone || review) && reviewUnits.has(model.current.unit));
  const useExplorer = explorer || developerStudio;
  if (model.family && model.family.members.filter(admitted).length > 1) {
    return <ComponentFamilyStudio key={developerStudio ? 'review' : 'default'} members={model.family.members}
      familyLabel={model.family.label} currentUnit={model.current.unit} relatedLinks={links.componentRelationLinks} explorer={useExplorer}
      developerStudio={developerStudio} initialUnit={developerStudio ? model.current.unit : undefined} compact={compact} renderStandards={renderStandards} />;
  }
  const adapter = adapterFor(model.current);
  // Focused pattern guides use the same executable example selector as the
  // family workspace; a pattern does not need a synthetic runtime adapter.
  if (!adapter && developerStudio && model.current.examples.length > 0) {
    return <PatternExample key={model.current.unit} member={model.current} ready={ready} compact={compact} renderStandards={renderStandards} />;
  }
  return adapter ? <EnvironmentProvider studio={Boolean(adapter.studio)}><DeveloperStudio key={developerStudio ? 'review' : 'default'} adapter={adapter} title={previewTitle(model.current, title ?? model.current.title)}
    measurements={model.current.measurements} componentRelations={model.current.componentRelations} relatedLinks={links.componentRelationLinks}
    previewFirst={developerStudio} developerStudio={developerStudio} compact={compact} reference={model.current.reference} renderStandards={renderStandards} /></EnvironmentProvider> : null;
}
