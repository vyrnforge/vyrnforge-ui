import { createElement as h } from 'react';
import { Icon } from '@vyrnforge/react/icon';
import { jsxText } from '../../../../../playground-config.mjs';

export const importLine = (component, path) => "import { " + component + " } from '@vyrnforge/react/" + path + "';";
export const label = (config, fallback) => config.label.trim() || fallback;
// Author concise JSX, with expression escaping only when needed for literal strings.
export const flag = (name, enabled) => enabled ? name : '';
export const quoted = value => typeof value === 'string' && !/["&<>{}\r\n]/.test(value)
  ? '"' + value + '"' : jsxText(value);
export const attribute = (name, value, defaultValue) => value === defaultValue ? '' : name + '=' + quoted(value);
export const content = value => /^[^&<>{}\r\n]+$/.test(value) && value === value.trim() ? value : jsxText(value);
export const indent = (value, spaces) => value.split('\n').map(line => ' '.repeat(spaces) + line).join('\n');
export function markup(name, attributes, children) {
  const props = attributes.filter(Boolean);
  const opening = '<' + name + (props.length ? ' ' + props.join(' ') : '');
  const multiline = props.length > 1 && opening.length > 72;
  const start = multiline ? '<' + name + '\n' + props.map(prop => '  ' + prop).join('\n') + '\n' : opening;
  if (children === undefined) return start + (multiline ? '/>' : ' />');
  const end = '</' + name + '>';
  if (!children.includes('\n') && !children.startsWith('<') && !multiline && start.length + children.length + end.length < 88) {
    return start + '>' + children + end;
  }
  return start + '>\n' + indent(children, 2) + '\n' + end;
}
// Pure snippets are JSX to paste inside an existing React component. Only examples
// whose selected behavior needs state/callbacks include a minimal component function.
export function snippet(imports, jsx, { setup = [], signature } = {}) {
  const body = signature || setup.length
    ? ['export function Example(' + (signature ?? '') + ') {',
      ...setup.map(line => '  ' + line), '  return (', indent(jsx, 4), '  );', '}'].join('\n')
    : jsx;
  return [...new Set(imports), '', body].join('\n');
}
export const iconImports = (symbol, path) => [
  importLine('Icon', 'icon'), "import { " + symbol + " } from '@vyrnforge/icons/" + path + "';",
];

// Documentation-only layout reservation. The transformed inner wrapper
// magnifies the single live component without changing its own CSS or props.
export function measurementSpecimen(action, as = 'div') {
  return h(as,{'data-vf-docs-measurement-reservation':''},
    h(as,{'data-vf-docs-measurement-magnifier':''},action));
}
