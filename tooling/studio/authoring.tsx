import type { ReactNode } from 'react';

const jsxText = (value: unknown) => '{' + JSON.stringify(value) + '}';
export type Configuration = Record<string, unknown>;
export type CollectionItem = { id: string; values: Record<string, string | number | boolean> };
export type PreviewProps = {
  config: Configuration;
  update: (key: string, value: string | number | boolean | readonly CollectionItem[]) => void;
  report?: ((name: string, payload?: Record<string, unknown>) => void) | undefined;
};

export const importLine = (component: string, path: string) => "import { " + component + " } from '@vyrnforge/react/" + path + "';";
export const label = (config: Configuration, fallback: string) => typeof config.label === 'string' ? config.label.trim() || fallback : fallback;
// Author concise JSX, with expression escaping only when needed for literal strings.
export const flag = (name: string, enabled: unknown) => enabled ? name : '';
export const quoted = (value: unknown): string => typeof value === 'string' && !/["&<>{}\r\n]/.test(value)
  ? '"' + value + '"' : jsxText(value);
export const attribute = (name: string, value: unknown, defaultValue?: unknown) => value === defaultValue ? '' : name + '=' + quoted(value);
export const content = (value: unknown): string => typeof value === 'string' && /^[^&<>{}\r\n]+$/.test(value) && value === value.trim() ? value : jsxText(value);
export const indent = (value: string, spaces: number) => value.split('\n').map(line => ' '.repeat(spaces) + line).join('\n');
export function markup(
  name: string,
  attributes: readonly (string | false | null | undefined)[],
  children?: string,
  { multilineChildren = false } = {},
): string {
  const props = attributes.filter(Boolean);
  const opening = '<' + name + (props.length ? ' ' + props.join(' ') : '');
  const multiline = props.length > 1 && opening.length > 72;
  const start = multiline ? '<' + name + '\n' + props.map(prop => '  ' + prop).join('\n') + '\n' : opening;
  if (children === undefined) return start + (multiline ? '/>' : ' />');
  const end = '</' + name + '>';
  if (!multilineChildren && !children.includes('\n') && !children.startsWith('<') && !multiline && start.length + children.length + end.length < 88) {
    return start + '>' + children + end;
  }
  return start + '>\n' + indent(children, 2) + '\n' + end;
}
// Pure snippets are JSX to paste inside an existing React component.
export function snippet(imports: readonly string[], jsx: string, { setup = [], signature }: { setup?: readonly string[]; signature?: string } = {}): string {
  const body = signature || setup.length
    ? ['export function Example(' + (signature ?? '') + ') {',
      ...setup.map(line => '  ' + line), '  return (', indent(jsx, 4), '  );', '}'].join('\n')
    : jsx;
  return [...new Set(imports), '', body].join('\n');
}
export const iconImports = (symbol: string, path: string) => [
  importLine('Icon', 'icon'), "import { " + symbol + " } from '@vyrnforge/icons/" + path + "';",
];

// Documentation-only layout reservation; native phrasing wrappers are intentional.
export function measurementSpecimen(action: ReactNode, Tag: 'div' | 'span' = 'div', fullWidth = false) {
  // A percentage-sized specimen needs a definite containing block at both levels.
  const size = fullWidth ? { inlineSize: '100%' } : undefined;
  return <Tag data-vf-docs-measurement-reservation="" style={size}>
    <Tag data-vf-docs-measurement-magnifier="" style={size}>{action}</Tag>
  </Tag>;
}

