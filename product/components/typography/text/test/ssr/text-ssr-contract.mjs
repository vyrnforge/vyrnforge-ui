import { readSsrOpeningTags } from '../../../../../../_test-support/ssr/markup.mjs';
import { assertSsrAttributes, requireSsrElement } from '../../../../../../_test-support/ssr/assert-elements.mjs';

// Check each authored semantic element and its actual typography role together.
export function assertTextSsr(html, { headingTag, headingId, headingVariant }) {
  const elements = readSsrOpeningTags(html);
  for (const [tag, attributes, variant] of [
    [headingTag, { id: headingId }, headingVariant],
    ['BLOCKQUOTE', { cite: 'https://example.com/source' }, 'body-lg'],
    ['TIME', { datetime: '2026-11-10' }, 'caption'],
    ['MARK', {}, 'body-md'],
  ]) {
    const element = requireSsrElement(elements, { tag, attributes }, 'Text ' + tag);
    assertSsrAttributes(element, { 'data-vf-text': true, 'data-vf-text-variant': variant }, 'Text ' + tag);
  }
}
