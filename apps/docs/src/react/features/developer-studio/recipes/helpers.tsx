import type { Configuration } from '../../../../../playground-config.mjs';
import { attribute } from '../../../../../../../tooling/studio/authoring.tsx';
export * from '../../../../../../../tooling/studio/authoring.tsx';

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
