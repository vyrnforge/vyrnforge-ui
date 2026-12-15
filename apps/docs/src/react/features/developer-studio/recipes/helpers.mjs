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
/** @param {readonly string[]} imports @param {string} jsx @param {{setup?: readonly string[], signature?: string}} [options] */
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

// Shared native image attributes. Samples and failure demonstrations remain recipe-owned.
/** @returns {{src: string, srcSet?: string, sizes?: string, loading?: 'lazy', decoding?: 'sync' | 'async'}} */
export function studioMediaProps(config, sample, unavailable = sample) {
  const custom = config.sourceMode === 'custom';
  const srcSet = custom ? config.srcSet.trim() : '';
  return {src: config.sourceMode === 'broken' ? unavailable : custom && config.src.trim() ? config.src.trim() : sample,
    ...(srcSet ? {srcSet, ...(config.sizes.trim() ? {sizes:config.sizes.trim()} : {})} : {}),
    ...(config.loading === 'lazy' ? {loading:'lazy'} : {}),
    ...(config.decoding !== 'auto' ? {decoding:config.decoding} : {})};
}
export const studioMediaAttributes = props => ['src','srcSet','sizes','loading','decoding'].map(key=>attribute(key,props[key],undefined));
// The same availability rules apply to every image-bearing specimen.
/** @param {(config: import('../../../../../playground-config.mjs').Configuration) => boolean} [active] */
export function studioMediaRules(active = () => true) {
  const custom = config=>active(config)&&config.sourceMode==='custom';
  const rule = available=>({available,hideWhenUnavailable:true});
  return {sourceMode:rule(active),src:rule(custom),srcSet:rule(custom),sizes:rule(config=>custom(config)&&Boolean(config.srcSet.trim())),loading:rule(active),decoding:rule(active)};
}
