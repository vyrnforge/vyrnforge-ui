import { defineIcon, type IconDefinition, type IconGlyphDefinition } from '@vyrnforge/core/icon';

// A short stroke with a butt cap disappears in sharp artwork. Author dots as
// filled shapes so bullets, ellipses and punctuation survive at small sizes.
type Dot = { x: number; y: number; radius?: number };

function dotPath({ x, y, radius = 1 }: Dot, sharp: boolean) {
  const width = radius * 2;
  if (sharp) return `M${x - radius} ${y - radius}h${width}v${width}h-${width}Z`;
  const arc = `a${radius} ${radius} 0 1 0`;
  return `M${x - radius} ${y}${arc} ${width} 0${arc} -${width} 0Z`;
}

function stroked(paths: readonly (string | Dot)[], sharp = false, strokeWidth = 1.75): IconGlyphDefinition {
  return {
    paths: paths.map((path) => typeof path === 'string' ? {
      d: path,
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth,
      strokeLinecap: sharp ? 'butt' : 'round',
      strokeLinejoin: sharp ? 'miter' : 'round',
    } : { d: dotPath(path, sharp), fill: 'currentColor' }),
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
  outlinePaths: readonly (string | Dot)[],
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
