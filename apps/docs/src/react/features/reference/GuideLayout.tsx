import type { ReactNode } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Link } from '@vyrnforge/react/link';
import type { StudioGuideBlock, StudioGuideSection } from '../developer-studio/model.ts';
import { renderBlocks } from './GuideContent.tsx';
import { evidenceDisclosure, type AccessibilityReferences } from './AccessibilityEvidence.tsx';

export interface GuideContent {
  title: string;
  intro: readonly StudioGuideBlock[];
  sections: readonly StudioGuideSection[];
}
export interface GuideSectionLink { id: string; heading: string }
interface ExampleLink { id: string; title: string }
interface ExampleIndex<T extends ExampleLink> { label: string; examples: readonly T[]; getId: (example: T) => string }
interface FamilyLink { unit: string; title: string; current?: boolean; href: string; pageKind?: string; purpose: string }
interface FamilyLinks { componentFamily?: readonly FamilyLink[]; componentFamilyLabel?: string | null; componentFamilyId?: string | null }

/** Shared article presentation: select compiler-owned sections, never copy guidance. */
export function slug(value: string) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
export function guideSection(content: GuideContent | null | undefined, heading: string) {
  return content?.sections.find(section => section.heading === heading);
}
export function guideBlocks(content: GuideContent | null | undefined, heading: string) {
  return renderBlocks(guideSection(content, heading)?.blocks);
}
export function guideSubsections(content: GuideContent | null | undefined, headings: readonly string[], prefix: string) {
  return headings.flatMap(heading => {
    const section = guideSection(content, heading);
    if (!section) return [];
    const id = prefix + '-' + slug(heading);
    return [<Flow as="section" gap="sm" key={id} className="vf-docs-guide-subsection" aria-labelledby={id}>
      <Text as="h3" variant="heading-sm" id={id}>{heading}</Text>
      {renderBlocks(section.blocks)}
    </Flow>];
  });
}
export function exampleJumpLinks<T extends ExampleLink>(label: string, examples: readonly T[], getId: (example: T) => string) {
  return <nav className="vf-docs-example-links vf-docs-toc-examples" aria-label={label + ' examples'}>
    <Text as="p">Examples</Text>
    <Flow as="ol" gap="none">{examples.map(example => <li key={example.id}><Link href={'#' + getId(example)}>{example.title}</Link></li>)}</Flow>
  </nav>;
}
export function guideToc<T extends ExampleLink>(sections: readonly GuideSectionLink[], exampleIndex: ExampleIndex<T> | null = null) {
  return <aside className="vf-docs-toc-region">
    <nav className="vf-docs-toc" aria-label="On this page">
      <Text as="p">On this page</Text>
      <Flow as="ol" gap="xs">{sections.map(({id, heading}) => <li key={id}><Link href={'#' + id}>{heading}</Link></li>)}</Flow>
    </nav>
    {exampleIndex ? exampleJumpLinks(exampleIndex.label, exampleIndex.examples, exampleIndex.getId) : null}
  </aside>;
}
export function familyNavigation(links: FamilyLinks, { compact = false } = {}) {
  const members = links.componentFamily ?? [];
  if (!members.length) return null;
  const familyLabel = links.componentFamilyLabel ?? 'Component family';
  return <nav aria-label={familyLabel} data-vf-docs-component-family={links.componentFamilyId ?? undefined} {...(compact ? {className:'vf-docs-family-reference-links'} : {})}>
    <Text as="h2" variant="heading-md">{compact ? 'Focused guides' : 'Choose the right ' + familyLabel.replace(/ family$/, '') + ' capability'}</Text>
    <Flow as="ul" gap="sm" {...(compact ? {direction:'inline' as const,wrap:'wrap' as const} : {})}>
      {members.map(member => <li key={member.unit}>
        {member.current ? <Text as="strong">{member.title + ' (current)'}</Text> : <Link href={member.href}>{'Explore ' + member.title + (member.pageKind === 'api' ? ' (API only)' : '')}</Link>}
        {compact ? null : <Text as="p">{member.purpose}</Text>}
      </li>)}
    </Flow>
  </nav>;
}
export function guideHeader(content: GuideContent, eyebrow: string, references: AccessibilityReferences | null | undefined, quickLinks: readonly { href: string; label: string }[] = []) {
  return <header className="vf-docs-component-header">
    <Text as="p" className="vf-docs-eyebrow" variant="overline">{eyebrow}</Text>
    <Text as="h1" variant="heading-lg">{content.title}</Text>
    {evidenceDisclosure(references)}
    <Text as="div" className="vf-docs-lede" variant="body-lg">{renderBlocks(content.intro, 'body-lg')}</Text>
    {quickLinks.length ? <Flow direction="inline" wrap="wrap" gap="sm" className="vf-docs-guide-quick-links">
      {quickLinks.map(link => <Link href={link.href} key={link.href}>{link.label}</Link>)}
    </Flow> : null}
  </header>;
}
type SectionAttributes = { [key: `data-${string}`]: string };
export function guidePart(section: GuideSectionLink, children: readonly ReactNode[], extra: SectionAttributes = {}) {
  return <Flow as="section" gap="md" key={section.id} aria-labelledby={section.id} {...extra}>
    <Text as="h2" variant="heading-md" id={section.id}>{section.heading}</Text>
    {children}
  </Flow>;
}
