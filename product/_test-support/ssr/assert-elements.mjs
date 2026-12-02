import assert from 'node:assert/strict';
import { readSsrOpeningTags } from './markup.mjs';

// Test fixtures only: require a unique actual opening element, not a string
// match in another attribute, sibling, comment, or serialized hydration data.
export function requireSsrElement(elements, { tag, attributes = {} }, label) {
  const matches = elements.filter((element) =>
    (!tag || element.tag === tag) &&
    Object.entries(attributes).every(([name, value]) =>
      value === true ? element.attributes.has(name) : element.attributes.get(name) === value));
  assert.equal(matches.length, 1, label + ': expected exactly one element');
  return matches[0];
}

export function assertSsrAttributes(element, expected, label) {
  for (const [name, value] of Object.entries(expected)) {
    const message = label + ': ' + name;
    if (value === true) assert.ok(element.attributes.has(name), message + ' missing');
    else if (value === null) assert.ok(!element.attributes.has(name), message + ' unexpectedly present');
    else assert.equal(element.attributes.get(name), value, message);
  }
}

export function assertSsrElement(html, selector, expected, label) {
  const element = requireSsrElement(readSsrOpeningTags(html), selector, label);
  assertSsrAttributes(element, expected, label);
  return element;
}
