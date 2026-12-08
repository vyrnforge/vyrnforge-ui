// Lossless display-only tokenizer, not a TSX parser. Original source is copied.
export type SourceTokenKind = 'plain' | 'keyword' | 'literal' | 'comment' | 'tag';
export interface SourceToken { kind: SourceTokenKind; text: string; offset: number }
export function sourceTokens(source: string): SourceToken[] {
  const pattern = /\/\/[^\r\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|<\/?[A-Z][\w.]*|\b(?:import|from|export|function|return|const|let|type|interface|true|false|null|undefined)\b/g;
  const result: SourceToken[] = [];
  let cursor = 0;
  for (const match of source.matchAll(pattern)) {
    const offset = match.index ?? 0;
    const value = match[0];
    if (offset > cursor) result.push({ kind: 'plain', text: source.slice(cursor, offset), offset: cursor });
    const kind = value.startsWith('//') || value.startsWith('/*') ? 'comment' : value.startsWith('"') || value.startsWith("'") ? 'literal' : value.startsWith('<') ? 'tag' : 'keyword';
    result.push({ kind, text: value, offset });
    cursor = offset + value.length;
  }
  if (cursor < source.length) result.push({ kind: 'plain', text: source.slice(cursor), offset: cursor });
  return result;
}
