import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Code, CodeBlock } from '@vyrnforge/react/code';
import { reactConsumerBlocks, reactConsumerSections } from '../../../../../react-content-policy.mjs';
import type { StudioGuideSection, StudioGuideBlock } from '../../developer-studio/model.ts';

export function renderUtilityInline(value: unknown) {
  return String(value).split(/(`[^`]+`|\*\*[^*]+\*\*)/g).filter(Boolean).map((token, index) => {
    if (token.startsWith('`') && token.endsWith('`')) return <Code key={index}>{token.slice(1,-1)}</Code>;
    if (token.startsWith('**') && token.endsWith('**')) return <Text as="strong" variant="label-md" key={index}>{token.slice(2,-2)}</Text>;
    return token;
  });
}
export function UtilitySections({ guide, prefix }: { guide: { sections: readonly StudioGuideSection[] }; prefix: string }) {
  const sections: readonly StudioGuideSection[] = reactConsumerSections(guide);
  return <>{sections.map(section => {
    const id = prefix + section.heading.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const blocks: readonly StudioGuideBlock[] = reactConsumerBlocks([...section.blocks]);
    return <Flow as="section" gap="sm" key={section.heading} aria-labelledby={id}>
      <Text as="h2" variant="heading-md" id={id}>{section.heading}</Text>
      {blocks.map((block,index) => block.type === 'list'
        ? <Flow as="ul" gap="xs" key={index}>{block.items.map((item,i) => <li key={i}>{renderUtilityInline(item)}</li>)}</Flow>
        : block.type === 'code' ? <CodeBlock key={index} tabIndex={0}>{block.text}</CodeBlock>
        : <Text as="p" key={index}>{renderUtilityInline(block.text)}</Text>)}
    </Flow>;
  })}</>;
}
