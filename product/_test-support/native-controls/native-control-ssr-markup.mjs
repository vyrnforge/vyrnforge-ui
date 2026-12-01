import assert from 'node:assert/strict';

// These inputs are controlled SSR fixture documents, not arbitrary user HTML.
// Match opening tags with quoted attribute values intact, ignoring comments
// and script payloads (Angular hydration serializes additional document data).
// This deliberately does not create a general-purpose HTML parsing library.
export function assertNativeControlSsrMarkup(html, contract) {
  const controls = [];
  const openingTags = /<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script\s*>|<([a-z][\w:-]*)(?=\s|\/?>)((?:[^"'<>]|"[^"]*"|'[^']*')*)>/gi;
  for (const match of html.matchAll(openingTags)) {
    if (!match[1]) continue;
    const attributes = new Map();
    const tokens = /(?:^|\s)([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+)))?/g;
    for (const token of match[2].matchAll(tokens)) {
      const name = token[1].toLowerCase();
      if (!attributes.has(name)) attributes.set(name, token[2] ?? token[3] ?? token[4] ?? '');
    }
    if (attributes.get('id') === 'control') {
      controls.push({ tag: match[1].toUpperCase(), attributes });
    }
  }

  const label = contract.id + ' SSR control';
  assert.equal(controls.length, 1, label + ' must render exactly one element with id="control"');
  const [{ tag, attributes }] = controls;
  assert.equal(tag, contract.semantics.tag, label + ' native tag');
  if (contract.semantics.type) assert.equal(attributes.get('type'), contract.semantics.type, label + ' native type');
  if (contract.semantics.role) assert.equal(attributes.get('role'), contract.semantics.role, label + ' native role');
  const hook = contract.hook ?? ('data-vf-' + contract.id);
  assert.ok(attributes.has(hook), label + ' must carry its actual component styling hook ' + hook);
}
