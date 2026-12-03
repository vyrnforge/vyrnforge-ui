import { readSsrOpeningTags } from './markup.mjs';
import { assertSsrAttributes, requireSsrElement } from './assert-elements.mjs';

// Dialog, Drawer and AlertDialog share these actual native region contracts.
// The caller still renders its own public API and supplies its own root intent.
export function assertStructuredDialogSsr(html, rootAttributes = {}, headerAttributes = {}) {
  const elements = readSsrOpeningTags(html);
  const root = requireSsrElement(elements, { tag: 'DIALOG', attributes: { id: 'structured' } }, 'Structured dialog');
  assertSsrAttributes(root, { 'data-vf-dialog-root': true, open: null, ...rootAttributes }, 'Structured dialog');
  const header = requireSsrElement(elements, { attributes: { 'data-vf-dialog-header': true } }, 'Dialog header');
  assertSsrAttributes(header, { 'data-vf-dialog-divider': true, ...headerAttributes }, 'Dialog header');
  requireSsrElement(elements, { attributes: { 'data-vf-dialog-body': true } }, 'Dialog body');
  requireSsrElement(elements, { attributes: { 'data-vf-dialog-footer': true } }, 'Dialog footer');
}
