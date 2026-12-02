// Controlled server-rendered test fixtures only; not a general HTML parser.
// Ignore script payloads/comments, preserve quoted attributes and normalize names.
export function readSsrOpeningTags(html) {
  const elements = [];
  const openingTags = /<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script\s*>|<([a-z][\w:-]*)(?=\s|\/?>)((?:[^"'<>]|"[^"]*"|'[^']*')*)>/gi;
  for (const match of html.matchAll(openingTags)) {
    if (!match[1]) continue;
    const attributes = new Map();
    const tokens = /(?:^|\s)([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+)))?/g;
    for (const token of match[2].matchAll(tokens)) {
      const name = token[1].toLowerCase();
      if (!attributes.has(name)) attributes.set(name, token[2] ?? token[3] ?? token[4] ?? '');
    }
    elements.push({ tag: match[1].toUpperCase(), attributes });
  }
  return elements;
}
