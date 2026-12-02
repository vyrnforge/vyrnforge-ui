import { assertSsrElement } from '../../../../../../_test-support/ssr/assert-elements.mjs';

// Bind each semantic attribute to the actual authored region or action.
export function assertOpenToastSsr(html) {
  assertSsrElement(
    html,
    { tag: 'DIV', attributes: { id: 'viewport' } },
    {
      'data-vf-toast-viewport': true,
      'aria-live': 'polite',
    },
    'Toast viewport',
  );
  assertSsrElement(
    html,
    { tag: 'DIV', attributes: { id: 'toast' } },
    {
      'data-vf-toast-root': true,
      'data-vf-open': true,
      role: 'status',
    },
    'Toast root',
  );
  assertSsrElement(
    html,
    { tag: 'BUTTON', attributes: { 'data-vf-toast-close': true } },
    {
      'aria-label': 'Tutup notifikasi',
      type: 'button',
    },
    'Toast close',
  );
}
