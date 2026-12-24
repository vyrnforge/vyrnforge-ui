import type { CSSProperties } from 'react';
import { Image, type ImageProps } from '@vyrnforge/react/image';
import {
  attribute,
  importLine,
  markup,
  snippet,
  type Configuration,
  type PreviewProps,
} from '../../../../../tooling/studio/authoring.tsx';
import { studioMediaProps, studioMediaAttributes, studioMediaRules } from '../../../../../tooling/studio/media.ts';
import { StudioImagePreview } from './StudioImagePreview.tsx';

type ImageConfig = Configuration & {
  aspectRatio: string;
  objectFit: NonNullable<CSSProperties['objectFit']>;
  objectPosition: string;
  decorative: boolean;
  alt: string;
  width: number;
};

const studioImageSource =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='320' viewBox='0 0 640 320'%3E%3Crect width='640' height='320' fill='%23c4d6e8'/%3E%3Ccircle cx='495' cy='96' r='45' fill='%23f3dc91'/%3E%3Cpath d='M0 260 210 100 410 265 500 195 640 295V320H0Z' fill='%235b8071'/%3E%3C/svg%3E";
function imageStyle(c: ImageConfig): CSSProperties | undefined {
  if (c.aspectRatio === 'natural') return undefined;
  return {
    aspectRatio: c.aspectRatio,
    objectFit: c.objectFit,
    ...(c.objectFit === 'cover' && c.objectPosition !== 'center' ? { objectPosition: c.objectPosition } : {}),
  };
}
function imageProps(c: ImageConfig): ImageProps {
  const media = studioMediaProps(c, studioImageSource);
  const style = imageStyle(c);
  return {
    ...media,
    alt: c.decorative ? '' : c.alt,
    width: c.width,
    // Only the uncropped sample has known intrinsic dimensions. An explicit
    // aspect ratio reserves its own box, even before the image loads.
    ...(!style && media.src === studioImageSource && !media.srcSet ? { height: Math.round(c.width / 2) } : {}),
    ...(style ? { style } : {}),
  };
}
export default {
  studio: true,
  previewEvents: false,
  configurationRules: {
    ...studioMediaRules(),
    alt: { available: (c: Configuration) => !c.decorative, hideWhenUnavailable: true },
    objectFit: { available: (c: Configuration) => c.aspectRatio !== 'natural', hideWhenUnavailable: true },
    objectPosition: {
      available: (c: Configuration) => c.aspectRatio !== 'natural' && c.objectFit === 'cover',
      hideWhenUnavailable: true,
    },
  },
  Preview({ config }: PreviewProps) {
    const props = imageProps(config as ImageConfig);
    return props.src === studioImageSource && !props.srcSet ? <Image {...props} /> : <StudioImagePreview {...props} />;
  },
  source(configuration: Configuration) {
    const props = imageProps(configuration as ImageConfig);
    return snippet(
      [importLine('Image', 'image')],
      markup('Image', [
        ...studioMediaAttributes(props),
        attribute('alt', props.alt),
        attribute('width', props.width),
        attribute('height', props.height),
        attribute('style', props.style),
      ]),
    );
  },
};
