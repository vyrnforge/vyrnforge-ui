import { assertSsrElement } from '../../../../../../_test-support/ssr/assert-elements.mjs';

// Accessibility must belong to the actual SVG, not an incidental wrapper.
export function assertDecorativeIconSsr(html) {
  assertSsrElement(html, { tag: 'SVG', attributes: { 'data-vf-icon': true } }, {
    'aria-hidden': 'true',
    'aria-label': null,
    role: null,
    focusable: 'false',
    'data-vf-variant': 'outlined',
    'data-vf-shape': 'rounded',
  }, 'Decorative Icon');
}

export function assertMeaningfulIconSsr(html) {
  assertSsrElement(html, { tag: 'SVG', attributes: { 'data-vf-icon': true } }, {
    'aria-hidden': null,
    'aria-label': 'Saved',
    role: 'img',
    focusable: 'false',
    'data-vf-variant': 'filled',
    'data-vf-shape': 'sharp',
  }, 'Meaningful Icon');
}
