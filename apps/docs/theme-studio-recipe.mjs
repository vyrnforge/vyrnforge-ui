// Pure docs recipe shared by Native and React; canonical variable identity, not a second token catalog.
export function componentValueType(id) {
  if (id === 'fab-font-family') return 'font-family';
  if (/(?:^|-)font-weight$/.test(id)) return 'font-weight';
  if (id === 'fab-shadow' || id === 'switch-thumb-shadow') return 'shadow';
  if (/letter-spacing$/.test(id)) return 'letter-spacing';
  if (/duration$/.test(id)) return 'duration';
  if (/font$/.test(id)) return 'font';
  if (/^shadow-/.test(id)) return 'shadow';
  if (/(?:color|background|foreground|highlight)$/.test(id)) return 'paint';
  return 'dimension';
}

function luminance(hex) {
  const rgb = [1, 3, 5].map((at) => {
    const x = parseInt(hex.slice(at, at + 2), 16) / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}
export function contrast(a, b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function readableOn(background) {
  return contrast('#ffffff', background) >= contrast('#0b1220', background)
    ? '#ffffff' : '#0b1220';
}

export const storageKey = 'vyrnforge.docs.theme-studio.v1';

export function brandRecipe({ palette, shades, shade, appearance, radius }) {
  const levels = Object.keys(shades);
  const at = levels.indexOf(shade);
  const direction = appearance === 'light' ? 1 : -1;
  const offset = at + 2 * direction >= 0 && at + 2 * direction < levels.length ? direction : -direction;
  return {
    name: palette + '-' + appearance + '-studio', appearance, palette:{ brand:shades },
    tokens: {
      '--vf-color-accent-background': '{brand.' + shade + '}',
      '--vf-color-accent-background-hover': '{brand.' + levels[at + offset] + '}',
      '--vf-color-accent-background-pressed': '{brand.' + levels[at + 2 * offset] + '}',
      '--vf-color-accent-foreground': readableOn(shades[shade]),
      '--vf-color-accent-subtle': '{brand.' + (appearance === 'light' ? '50' : '900') + '}',
      '--vf-color-accent-subtle-hover': '{brand.' + (appearance === 'light' ? '100' : '800') + '}',
      '--vf-color-focus-ring': '{brand.' + (appearance === 'light' ? '600' : '300') + '}',
      '--vf-radius-surface': radius + 'px',
      '--vf-control-radius': Math.max(0, radius - 4) + 'px',
    },
  };
}
