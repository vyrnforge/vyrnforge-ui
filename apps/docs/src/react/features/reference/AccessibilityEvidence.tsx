import { Flow, AutoGrid } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Code } from '@vyrnforge/react/code';
import { Link } from '@vyrnforge/react/link';
import { standardsCopy, criteriaHeading, criterionLearningNote } from '../../../../standards-presentation.mjs';
import { ReferenceTable } from '../developer-studio/components/ReferenceTable.tsx';

interface StandardReference { label: string; url?: string | null }
interface CriterionReference { id: string; label?: string | null; url?: string | null }
export interface AccessibilityReferences {
  standards: readonly StandardReference[];
  criteria?: readonly CriterionReference[];
  ownership?: { library?: readonly string[]; consumer?: readonly string[] };
  evidence?: { browser?: string; assistiveTechnology?: string };
  hasNativeReference?: boolean;
  nativeBaseline?: string | null;
  mappingStatus: string;
  reviewStatus: string;
}

function StandardLinks({ standards }: { standards: readonly StandardReference[] }) {
  return <Flow as="ul" direction="inline" wrap="wrap" gap="xs" className="vf-docs-standards-primary" aria-label="Standards">
    {standards.map((standard, i) => <li key={i}>
      {standard.url ? <Link href={standard.url}>{standard.label}</Link> : <Text as="span">{standard.label}</Text>}
    </li>)}
  </Flow>;
}

/** Render the compiler's evidence projection; do not infer conformance. */
export function accessibilityEvidence(references: AccessibilityReferences | null | undefined, Heading: 'h2' | 'h3' = 'h2', structured = false) {
  if (!references) return null;
  const criteria = references.criteria ?? [];
  const hasBaselineNote = Boolean(references.nativeBaseline && !references.hasNativeReference);
  if (structured) return <Flow as="section" gap="sm" className="vf-docs-standards" data-vf-docs-accessibility="" aria-label="Accessibility references">
    <Text as="h3" variant="heading-sm">{standardsCopy.title}</Text>
    <Text variant="body-sm" tone="secondary">{'Recorded mapping: ' + references.mappingStatus + ' · Review: ' + references.reviewStatus}</Text>
    {references.nativeBaseline ? <Text variant="body-sm">{standardsCopy.baselineLabel + ': ' + references.nativeBaseline}</Text> : null}
    <StandardLinks standards={references.standards} />
    {references.ownership?.consumer?.length ? <details>
      <summary>Library and application responsibilities</summary>
      <Flow gap="sm">
        {references.ownership.library?.length ? <>
          <Text as="h4" variant="label-md">Library</Text>
          <ul>{references.ownership.library.map(item => <li key={item}>{item}</li>)}</ul>
        </> : null}
        <Text as="h4" variant="label-md">Application</Text>
        <ul>{references.ownership.consumer.map(item => <li key={item}>{item}</li>)}</ul>
      </Flow>
    </details> : null}
    {references.evidence?.browser && references.evidence.assistiveTechnology ? (
      <Text variant="body-sm" tone="secondary">
        Browser evidence · {references.evidence.browser} · Assistive technology · {references.evidence.assistiveTechnology}
      </Text>
    ) : null}
    {criteria.length ? <ReferenceTable label="WCAG requirements" columns={['Criterion', 'Requirement', 'Application guidance']}
      rows={criteria.map(criterion => ({ key: criterion.id, cells: [
        <Code key="id">{criterion.id}</Code>,
        criterion.url ? <Link key="link" href={criterion.url}>{criterion.label}</Link> : criterion.label ?? 'Unresolved reference',
        criterionLearningNote(criterion) ?? 'Consult the normative reference.',
      ] }))} /> : null}
    <Text variant="body-sm" tone="secondary">{(references.reviewStatus === 'review-required' ? standardsCopy.reviewRequired + ' ' : '') + standardsCopy.scope + ' These mappings are not a conformance claim.'}</Text>
  </Flow>;
  return <Flow as="section" gap="sm" className="vf-docs-standards" data-vf-docs-accessibility="" aria-labelledby="react-accessibility-heading">
    <Heading id="react-accessibility-heading">{standardsCopy.heading}</Heading>
    <StandardLinks standards={references.standards} />
    {criteria.length || hasBaselineNote ? <details className="vf-docs-standards-details">
      <summary>{criteriaHeading(criteria.length)}</summary>
      {criteria.length ? <AutoGrid as="ul" minItemSize="20rem" gap="sm" aria-label="WCAG requirements">
        {criteria.map((criterion, i) => <li key={i}>
          {criterion.url ? <Link href={criterion.url}><Code>{criterion.id}</Code>{' '}{criterion.label}</Link> : <Text as="span">{criterion.id}</Text>}
          {criterionLearningNote(criterion) ? <Text as="p" className="vf-docs-criterion-note">{criterionLearningNote(criterion)}</Text> : null}
        </li>)}
      </AutoGrid> : null}
      {hasBaselineNote ? <Text as="p" className="vf-docs-standards-baseline">{standardsCopy.baselineLabel + ': ' + references.nativeBaseline}</Text> : null}
    </details> : null}
    <Text as="p" className="vf-docs-standards-note">{references.reviewStatus === 'review-required' ? standardsCopy.reviewRequired + ' ' : ''}{standardsCopy.scope}</Text>
  </Flow>;
}

export function evidenceDisclosure(references: AccessibilityReferences | null | undefined) {
  if (!references) return null;
  return <details key="evidence" className="vf-docs-reference-details" data-vf-docs-standards-disclosure="">
    <summary>{standardsCopy.title}</summary>
    {accessibilityEvidence(references)}
  </details>;
}
