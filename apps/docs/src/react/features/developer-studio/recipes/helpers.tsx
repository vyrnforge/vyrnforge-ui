import type { ReactNode } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Input } from '@vyrnforge/react/input';
import { jsxText } from '../../../../../playground-config.mjs';
import type { Configuration } from '../../../../../playground-config.mjs';

export const importLine = (component: string, path: string) => "import { " + component + " } from '@vyrnforge/react/" + path + "';";
export const label = (config: Configuration, fallback: string) => typeof config.label === 'string' ? config.label.trim() || fallback : fallback;
// Author concise JSX, with expression escaping only when needed for literal strings.
export const flag = (name: string, enabled: unknown) => enabled ? name : '';
export const quoted = (value: unknown): string => typeof value === 'string' && !/["&<>{}\r\n]/.test(value)
  ? '"' + value + '"' : jsxText(value);
export const attribute = (name: string, value: unknown, defaultValue?: unknown) => value === defaultValue ? '' : name + '=' + quoted(value);
export const content = (value: unknown): string => typeof value === 'string' && /^[^&<>{}\r\n]+$/.test(value) && value === value.trim() ? value : jsxText(value);
export const indent = (value: string, spaces: number) => value.split('\n').map(line => ' '.repeat(spaces) + line).join('\n');
export function markup(name: string, attributes: readonly (string | false | null | undefined)[], children?: string): string {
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

// Native action types share one real form specimen and public usage projection.
type ActionReport = (name: string, payload?: Record<string, unknown>) => void;
export function nativeActionForm(type: string, action: ReactNode, report?: ActionReport) {
  if (type !== 'submit' && type !== 'reset') return action;
  return <Flow as="form" gap="sm" align="center" style={{inlineSize:'100%'}}
    onSubmit={event=>{event.preventDefault();report?.('onSubmit',{});}} onReset={()=>report?.('onReset',{})}>
    <label>Form value <Input name="example" defaultValue="Example" /></label>{action}
  </Flow>;
}
export function nativeActionSource(type: string, imports: string[], action: string, setup: readonly string[] = []) {
  return type === 'submit' || type === 'reset'
    ? snippet([...imports,importLine('Input','input'),importLine('Flow','layout')],
      markup('Flow',['as="form"','gap="sm"','align="center"','onSubmit={event => event.preventDefault()}'],
        '<label>Form value <Input name="example" defaultValue="Example" /></label>\n'+action),
      {setup:[...setup,'// Native form behavior; handle submission in your application.']})
    : snippet(imports,action,{setup});
}
// Documentation-only layout reservation; native phrasing wrappers are intentional.
export function measurementSpecimen(action: ReactNode, Tag: 'div' | 'span' = 'div') {
  return <Tag data-vf-docs-measurement-reservation=""><Tag data-vf-docs-measurement-magnifier="">{action}</Tag></Tag>;
}

interface MediaProps { src?: string; srcSet?: string; sizes?: string; loading?: 'lazy' | 'eager'; decoding?: 'sync' | 'async' | 'auto' }
const mediaText = (value: unknown) => typeof value === 'string' ? value.trim() : '';
export function studioMediaProps(config: Configuration, sample: string, unavailable = sample): MediaProps & { src: string } {
  const custom = config.sourceMode === 'custom';
  const srcSet = custom ? mediaText(config.srcSet) : '';
  const src = mediaText(config.src);
  const sizes = mediaText(config.sizes);
  return {src: config.sourceMode === 'broken' ? unavailable : custom && src ? src : sample,
    ...(srcSet ? {srcSet, ...(sizes ? {sizes} : {})} : {}),
    ...(config.loading === 'lazy' ? {loading:'lazy'} : {}),
    ...(config.decoding === 'sync' || config.decoding === 'async' ? {decoding:config.decoding} : {})};
}
export const studioMediaAttributes = (props: { [K in keyof MediaProps]?: MediaProps[K] | undefined }) => (['src','srcSet','sizes','loading','decoding'] as const).map(key=>attribute(key,props[key],undefined));
export function studioMediaRules(active: (config: Configuration) => boolean = () => true) {
  const custom = (config: Configuration) => active(config)&&config.sourceMode==='custom';
  const rule = (available: (config: Configuration) => boolean) => ({available,hideWhenUnavailable:true});
  return {sourceMode:rule(active),src:rule(custom),srcSet:rule(custom),sizes:rule(config=>custom(config)&&Boolean(mediaText(config.srcSet))),loading:rule(active),decoding:rule(active)};
}
