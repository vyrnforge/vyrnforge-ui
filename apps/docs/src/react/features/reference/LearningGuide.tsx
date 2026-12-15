import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { CodeBlock } from '@vyrnforge/react/code';
import { Link } from '@vyrnforge/react/link';
import type { StudioGuideBlock, StudioGuideSection } from '../developer-studio/model.ts';
import type { AccessibilityReferences } from './AccessibilityEvidence.tsx';
import type { GuideExample } from './reference-model.ts';
import { guideHeader, guidePart, guideToc, slug } from './GuideLayout.tsx';
import { renderBlocks } from './GuideContent.tsx';

export interface LearningGuideModel {
  title:string;
  intro:readonly StudioGuideBlock[];
  setup:readonly StudioGuideBlock[];
  sections:readonly StudioGuideSection[];
  examples:readonly (GuideExample & {href:string;styleSource?:string})[];
  unpublishedExamples:readonly {id:string;title:string}[];
  standards?: AccessibilityReferences | null;
  playgroundHref:string;
  apiHref:string|null;
}

type LearningExample = LearningGuideModel['examples'][number];

function exampleAnchor(example: LearningExample) {
  return 'learn-example-' + slug(example.id);
}

function learningExample(example: LearningExample) {
  return <Flow as="article" gap="sm" key={example.id} id={exampleAnchor(example)} className="vf-docs-example" data-vf-docs-learning-example={example.id}>
    <Text as="h3" variant="heading-sm">{example.title}</Text>
    {example.description?<Text as="p">{example.description}</Text>:null}
    <Link href={example.href}>{'Run '+example.title}</Link>
    <details className="vf-docs-source-disclosure"><summary>View React TSX source</summary><CodeBlock tabIndex={0}>{example.source}</CodeBlock></details>
    {example.styleSource?<details className="vf-docs-source-disclosure"><summary>View companion CSS</summary><CodeBlock tabIndex={0}>{example.styleSource}</CodeBlock></details>:null}
  </Flow>;
}

/** Reading mode is an authored guide, not a second interactive workspace.
 * The build projects real content and checked-in examples from one owner. */
export function LearningGuide({guide}:{guide:LearningGuideModel}) {
  const content={title:guide.title+' usage guide',intro:guide.intro,sections:guide.sections};
  const setup={id:'learn-setup',heading:'Get started'};
  const examples={id:'learn-examples',heading:'Runnable examples'};
  const topics=guide.sections.map((section,index)=>({...section,id:'learn-'+slug(section.heading)+'-'+(index+1)}));
  // Match only compiler-owned documentationSection values. Unscoped examples
  // and associations to intentionally omitted headings retain a runnable home.
  const byHeading = new Map(topics.map(topic=>[topic.heading, [] as LearningExample[]]));
  const remaining: LearningExample[] = [];
  for (const example of guide.examples) {
    const contextual = example.documentationSection ? byHeading.get(example.documentationSection) : undefined;
    if (contextual) contextual.push(example);
    else remaining.push(example);
  }
  const sections=[...(guide.setup.length?[setup]:[]),...topics,...(guide.examples.length?[examples]:[])];
  return <div className="vf-docs-content-grid vf-docs-usage-guide-layout" data-vf-docs-learning-guide="">
    {guideToc(sections,guide.examples.length?{label:guide.title,examples:guide.examples,getId:exampleAnchor}:null)}
    <Flow as="article" gap="xl" className="vf-docs-article vf-docs-usage-guide">
      {guideHeader(content,'React · Usage guide',guide.standards,[
        {href:guide.playgroundHref,label:'Open Playground'},
        ...(guide.apiHref?[{href:guide.apiHref,label:'Public React API'}]:[]),
      ])}
      {guide.setup.length?guidePart(setup,renderBlocks(guide.setup)):null}
      {topics.map(section=>guidePart(section,[
        ...renderBlocks(section.blocks),
        ...(byHeading.get(section.heading)??[]).map(learningExample),
      ]))}
      {guide.examples.length?guidePart(examples,[
        <Text key="intro" as="p">Each example uses checked-in React source and runs in its own document. Topic-specific examples appear beside their guidance above.</Text>,
        <Flow as="ul" gap="xs" key="index">{guide.examples.map(example=><li key={example.id}><Link href={'#'+exampleAnchor(example)}>{example.title}</Link></li>)}</Flow>,
        ...remaining.map(learningExample),
      ]):null}
      {guide.unpublishedExamples.length?<Flow as="section" gap="xs" data-vf-docs-unpublished-examples="">
        <Text as="h2" variant="heading-md">Examples not published in this build</Text>
        <Text as="p" tone="secondary">These authored scenarios do not have a runnable documentation page in the current build.</Text>
        <Flow as="ul" gap="xs">{guide.unpublishedExamples.map(example=><li key={example.id}>{example.title}</li>)}</Flow>
      </Flow>:null}
      <Flow direction="inline" wrap="wrap" gap="md">
        <Link href={guide.playgroundHref}>Back to Playground</Link>
        {guide.apiHref?<Link href={guide.apiHref}>Explore the API reference</Link>:null}
      </Flow>
    </Flow>
  </div>;
}
