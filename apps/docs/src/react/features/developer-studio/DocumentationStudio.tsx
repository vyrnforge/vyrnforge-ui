import { useEffect, useState } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { hasStudioRecipe, resolveStudioAdapter } from '../../../../react-studio-recipes.mjs';
import { DeveloperStudio } from './DeveloperStudio.tsx';
import { CapabilityExplorer } from './components/CapabilityExplorer.tsx';
import { PatternExample } from './components/PatternExample.tsx';
import { useCapabilitySelection } from './state/workspace.ts';
import type { StudioAdapter, StudioMember, StudioPageModel } from './model.ts';

function admitted(member: StudioMember) { return hasStudioRecipe(member.unit) || member.examples.length > 0; }
function previewTitle(member: StudioMember, fallback = member.title) {
  if (member.unit === 'component:number-field') return 'NumberField';
  if (member.unit === 'component:side-nav') return 'SideNav';
  return fallback;
}
function adapterFor(member: StudioMember): StudioAdapter | null {
  // Existing compiled model + executable registry remain the sole source of recipes.
  return resolveStudioAdapter(member) as StudioAdapter | null;
}
interface FamilyProps {
  members: readonly StudioMember[]; familyLabel: string; relatedLinks?: Record<string, string> | undefined;
  explorer: boolean; developerStudio: boolean; initialUnit?: string | undefined;
}
function ComponentFamilyStudio({ members, familyLabel, relatedLinks, explorer, developerStudio, initialUnit }: FamilyProps) {
  const available = members.filter(admitted);
  const { active, select, ready } = useCapabilitySelection(available, initialUnit);
  if (!active) return null;
  const adapter = adapterFor(active);
  return <Flow gap="md" data-vf-docs-family-studio="">
    <CapabilityExplorer members={available} active={active} familyLabel={familyLabel} explorer={explorer} ready={ready} select={select} />
    {adapter ? <DeveloperStudio key={active.unit} adapter={adapter} title={previewTitle(active)} measurements={active.measurements}
      componentRelations={active.componentRelations} relatedLinks={relatedLinks} previewFirst={explorer} developerStudio={developerStudio} />
      : <PatternExample key={active.unit} member={active} ready={ready} />}
  </Flow>;
}

export function hasDocumentationStudio(model?: StudioPageModel | null) {
  return Boolean(model && (hasStudioRecipe(model.current.unit) || (model.family?.members.filter(admitted).length ?? 0) > 1));
}
const reviewUnits = new Set(['component:button', 'component:text', 'component:combobox', 'component:dialog', 'component:slider', 'component:app-shell']);
interface DocumentationStudioProps {
  links: { studioPage?: StudioPageModel | null; componentRelationLinks?: Record<string, string> };
  title?: string;
  explorer?: boolean;
}
export function DocumentationStudio({ links, title, explorer = false }: DocumentationStudioProps) {
  const model = links.studioPage;
  const [review, setReview] = useState(false);
  useEffect(() => { setReview(new URLSearchParams(window.location.search).get('studio') === 'developer'); }, []);
  if (!model) return null;
  const developerStudio = review && reviewUnits.has(model.current.unit);
  const useExplorer = explorer || developerStudio;
  if (model.family && model.family.members.filter(admitted).length > 1) {
    return <ComponentFamilyStudio key={developerStudio ? 'review' : 'default'} members={model.family.members}
      familyLabel={model.family.label} relatedLinks={links.componentRelationLinks} explorer={useExplorer}
      developerStudio={developerStudio} initialUnit={developerStudio ? model.current.unit : undefined} />;
  }
  const adapter = adapterFor(model.current);
  return adapter ? <DeveloperStudio key={developerStudio ? 'review' : 'default'} adapter={adapter} title={previewTitle(model.current, title ?? model.current.title)}
    measurements={model.current.measurements} componentRelations={model.current.componentRelations} relatedLinks={links.componentRelationLinks}
    previewFirst={developerStudio} developerStudio={developerStudio} /> : null;
}
