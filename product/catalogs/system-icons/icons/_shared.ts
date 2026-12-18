import { defineIcon, type IconDefinition, type IconGlyphDefinition } from '@vyrnforge/core/icon';

function stroked(paths: readonly string[], sharp = false, strokeWidth = 1.75): IconGlyphDefinition {
  return {
    paths: paths.map((d) => ({
      d,
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth,
      strokeLinecap: sharp ? 'butt' : 'round',
      strokeLinejoin: sharp ? 'miter' : 'round',
    })),
  };
}

// Line symbols keep the same centerline and gain weight in the filled treatment.
export function lineIcon(name: string, paths: readonly string[], weight = 2.75): IconDefinition {
  return defineIcon({
    name,
    outlined: stroked(paths),
    filled: stroked(paths, false, weight),
    sharp: {
      outlined: stroked(paths, true),
      filled: stroked(paths, true, weight),
    },
  });
}

export function catalogIcon(
  name: string,
  outlinePaths: readonly string[],
  filledPaths: readonly string[],
  options: { sharpFilled?: readonly string[]; fillRule?: 'evenodd' | 'nonzero' } = {},
): IconDefinition {
  function filled(paths: readonly string[]): IconGlyphDefinition {
    return {
      paths: paths.map((d) => ({ d, fill: 'currentColor', ...(options.fillRule && { fillRule: options.fillRule }) })),
    };
  }

  return defineIcon({
    name,
    outlined: stroked(outlinePaths),
    filled: filled(filledPaths),
    sharp: {
      outlined: stroked(outlinePaths, true),
      filled: filled(options.sharpFilled ?? filledPaths),
    },
  });
}
