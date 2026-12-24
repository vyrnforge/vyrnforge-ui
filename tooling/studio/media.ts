import type { ImageProps } from '@vyrnforge/react/image';
import { attribute, type Configuration } from './authoring.tsx';

const mediaKeys = ['src', 'srcSet', 'sizes', 'loading', 'decoding'] as const;
type MediaProps = Pick<ImageProps, (typeof mediaKeys)[number]>;

const mediaText = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
export function studioMediaProps(config: Configuration, sample: string, unavailable = sample) {
  const custom = config.sourceMode === 'custom';
  const srcSet = custom ? mediaText(config.srcSet) : '';
  const src = mediaText(config.src);
  const sizes = mediaText(config.sizes);
  return {
    src: config.sourceMode === 'broken' ? unavailable : custom && src ? src : sample,
    ...(srcSet ? { srcSet, ...(sizes ? { sizes } : {}) } : {}),
    ...(config.loading === 'lazy' ? { loading: 'lazy' } : {}),
    ...(config.decoding === 'sync' || config.decoding === 'async' ? { decoding: config.decoding } : {}),
  } satisfies MediaProps;
}
export const studioMediaAttributes = (props: MediaProps) => mediaKeys.map((key) => attribute(key, props[key]));
export function studioMediaRules(active: (config: Configuration) => boolean = () => true) {
  const custom = (config: Configuration) => active(config) && config.sourceMode === 'custom';
  const rule = (available: (config: Configuration) => boolean) => ({ available, hideWhenUnavailable: true });
  return {
    sourceMode: rule(active),
    src: rule(custom),
    srcSet: rule(custom),
    sizes: rule((config) => custom(config) && Boolean(mediaText(config.srcSet))),
    loading: rule(active),
    decoding: rule(active),
  };
}
