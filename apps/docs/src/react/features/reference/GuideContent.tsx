import { Code, CodeBlock } from '@vyrnforge/react/code';
import { Text } from '@vyrnforge/react/text';
import type { TextVariant } from '@vyrnforge/react/text';
import { reactConsumerBlocks } from '../../../../react-content-policy.mjs';
import type { StudioGuideBlock } from '../developer-studio/model.ts';

function renderInline(value: string) {
  // The compiler owns authored content; render inline semantics without injecting HTML.
  return String(value).split(/(`[^`]+`|\*\*[^*]+\*\*)/g).filter(Boolean).map((token, index) => {
    if (token.startsWith('`') && token.endsWith('`'))
      return <Code key={index}>{token.slice(1, -1)}</Code>;
    if (token.startsWith('**') && token.endsWith('**'))
      return <Text as="strong" variant="label-md" key={index}>{token.slice(2, -2)}</Text>;
    return token;
  });
}

export function renderBlocks(blocks: readonly StudioGuideBlock[] = [], paragraphVariant: TextVariant = 'body-md') {
  const visible: readonly StudioGuideBlock[] = reactConsumerBlocks([...blocks]);
  return visible.map((block, i) => {
    if (block.type === 'list') return <ul key={i}>{block.items.map((item, j) => <li key={j}>{renderInline(item)}</li>)}</ul>;
    if (block.type === 'code') return <CodeBlock key={i} tabIndex={0}>{block.text}</CodeBlock>;
    return <Text as="p" variant={paragraphVariant} key={i}>{renderInline(block.text)}</Text>;
  });
}
