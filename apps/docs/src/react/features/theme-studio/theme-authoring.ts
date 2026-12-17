import { createTheme, renderThemeCss, colors, tokens } from '@vyrnforge/react';
import type { ColorRole, CreateThemeOptions, ThemeDefinition, ThemeTokenOverrides } from '@vyrnforge/react';
import { runtimeTokenDefinitions, runtimeTokenCompilation, componentThemeTokens } from '../../../../../../product/foundations/design-tokens/source.mjs';
import { presets, validSlug, validateDraft, parseDraft, isTokenValueType } from '../../../shared/theme-studio/draft-model.ts';
import type { ThemeDraft, ThemeMode, TokenValueType, CatalogDescriptor } from '../../../shared/theme-studio/draft-model.ts';

type TokenGroup = Exclude<keyof typeof tokens, 'color'>;
interface ColorEntry extends CatalogDescriptor { color: true; role: ColorRole; description: string }
interface TokenEntry extends CatalogDescriptor { color?: false; group: TokenGroup; key: string; valueType: TokenValueType; baseline: string | undefined; description: string }
export type CatalogEntry = ColorEntry | TokenEntry;
// The shared compiler is JavaScript. Its admitted definitions and resolved
// string values are the boundary, not a replicated token inventory.
const definitions: Readonly<Record<string, { type: string; reference?: string; emit?: string }>> = runtimeTokenDefinitions;
const baselineValues: Readonly<Record<string, string>> = runtimeTokenCompilation.values;

export const themeableColorRoles = (Object.keys(colors) as ColorRole[]).filter(role => !['primary', 'secondary', 'background'].includes(role));
export const friendly = (role: string) => role === 'onAccent' ? 'accent foreground' : role.replace(/[A-Z]/g, letter => ' ' + letter.toLowerCase());
export const tokenId = (reference: string) => reference.slice(9, -1);

function catalogType(reference: string): TokenValueType {
  const type = definitions[reference.slice(4, -1)]?.type;
  if (type === undefined) return componentValueType(tokenId(reference));
  if (!isTokenValueType(type)) throw new TypeError('Unsupported Theme Studio token type: ' + type);
  return type;
}
const tokenGroups = (Object.keys(tokens) as (keyof typeof tokens)[]).filter((group): group is TokenGroup => group !== 'color');
export const catalog: Readonly<Record<string, CatalogEntry>> = Object.fromEntries([
  ...themeableColorRoles.map((role): [string, ColorEntry] => [tokenId(colors[role]), { color: true, role, description: friendly(role) + ' semantic color (#RRGGBB)' }]),
  ...tokenGroups.flatMap(group => Object.entries(tokens[group]).map(([key, reference]): [string, TokenEntry] => [tokenId(reference), {
    group, key, valueType: catalogType(reference), baseline: baselineValues[reference.slice(4, -1)],
    description: friendly(group) + ' / ' + friendly(key) + ' (public token override; omitted values inherit the baseline)',
  }])),
]);
export const foundationEntries = Object.entries(catalog).filter((entry): entry is [string, TokenEntry] => !entry[1].color);

function componentValueType(id: string): TokenValueType {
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
// A source-level parity guard: the authoring UI must not drift from admitted Web tokens.
const admitted = [...Object.keys(runtimeTokenDefinitions), ...componentThemeTokens].map(name => name.slice(5));
if (new Set(admitted).size !== Object.keys(catalog).length || admitted.some(id => !Object.hasOwn(catalog, id))) {
  throw new Error('Theme Studio catalog diverges from canonical public tokens');
}

function overridesFor(draft: ThemeDraft, mode: ThemeMode) {
  const roleEdits: Record<string, string> = {};
  const groups: Record<string, Record<string, string>> = {};
  for (const [id, value] of Object.entries(draft.overrides[mode])) {
    const entry = catalog[id];
    if (!entry) throw new TypeError('Unknown Theme Studio token: ' + id);
    if (entry.color) roleEdits[mode + ':' + entry.role] = value;
    else (groups[entry.group] ??= {})[entry.key] = value;
  }
  return { roleEdits, groups };
}
export function themeValue(theme: ThemeDefinition, role: ColorRole): string {
  const value = theme.variables[colors[role].slice(4, -1)];
  if (value === undefined) throw new Error('Theme is missing semantic color: ' + role);
  return value;
}

function luminance(hex: string) {
  const rgb = [1, 3, 5].map(at => {
    const x = parseInt(hex.slice(at, at + 2), 16) / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return (rgb[0] ?? 0) * 0.2126 + (rgb[1] ?? 0) * 0.7152 + (rgb[2] ?? 0) * 0.0722;
}
export function contrast(a: string, b: string) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function readableOn(background: string) {
  return contrast('#ffffff', background) >= contrast('#0b1220', background) ? '#ffffff' : '#0b1220';
}
export function buildTheme({ palette, shades, shade, appearance, roleEdits, radius }: {
  palette: string;
  shades: Record<string, string>;
  shade: string;
  appearance: ThemeMode;
  roleEdits: Record<string, string>;
  radius: number;
}) {
  const levels = Object.keys(shades);
  const at = levels.indexOf(shade);
  const direction = appearance === 'light' ? 1 : -1;
  const directionFits = at + 2 * direction >= 0 && at + 2 * direction < levels.length;
  const offset = directionFits ? direction : -direction;
  const hover = levels[at + offset];
  const pressed = levels[at + 2 * offset];
  const selected = shades[shade];
  if (at < 0 || hover === undefined || pressed === undefined || selected === undefined) throw new TypeError('Invalid Theme Studio palette shade: ' + shade);
  const base = {
    accent: '{brand.' + shade + '}',
    accentHover: '{brand.' + hover + '}',
    accentPressed: '{brand.' + pressed + '}',
    onAccent: readableOn(selected),
    accentSubtle: '{brand.' + (appearance === 'light' ? '50' : '900') + '}',
    accentSubtleHover: '{brand.' + (appearance === 'light' ? '100' : '800') + '}',
    focus: '{brand.' + (appearance === 'light' ? '600' : '300') + '}',
  };
  const edits = Object.fromEntries(
    Object.entries(roleEdits).filter(([name]) => name.startsWith(appearance + ':'))
      .map(([name, value]) => [name.slice(appearance.length + 1), value]),
  );
  return {
    name: palette + '-' + appearance + '-studio',
    appearance,
    palette: { brand: shades },
    colors: { ...base, ...edits },
    tokens: { radius: { surface: radius + 'px', control: Math.max(0, radius - 4) + 'px' } },
  } satisfies CreateThemeOptions;
}

export const storageKey = 'vyrnforge.docs.theme-studio.v1';
export function themeDefinitions(draft: ThemeDraft) {
  const preset = presets.find(p => p.id === draft.preset);
  if (!preset) throw new TypeError('Unknown Theme Studio palette: ' + draft.preset);
  const shades = { ...preset.shades, ...draft.paletteOverrides };
  const name = validSlug(draft.name) ? draft.name : 'my-brand';
  function definition(mode: ThemeMode) {
    const { roleEdits, groups } = overridesFor(draft, mode);
    const base = buildTheme({ palette: draft.preset, shades, shade: draft.shades[mode], appearance: mode, roleEdits, radius: draft.radius });
    const tokenOverrides: ThemeTokenOverrides = { ...groups, radius: { ...base.tokens.radius, ...groups.radius } };
    const options: CreateThemeOptions = { ...base, name: name + '-' + mode, tokens: tokenOverrides };
    return { options, theme: createTheme(options) };
  }
  return { light: definition('light'), dark: definition('dark') };
}
export function previewCss(theme: ThemeDefinition, name: string) {
  return renderThemeCss({ ...theme, name });
}
type DraftStorage = Pick<Storage, 'getItem' | 'setItem'>;
export function savedTheme(storage: DraftStorage) {
  const raw = storage.getItem(storageKey);
  return raw ? parseDraft(raw, catalog) : null;
}
export function savedThemes(storage: DraftStorage) {
  const raw = storage.getItem(storageKey + '.library');
  if (!raw) return [];
  const list: unknown = JSON.parse(raw);
  if (!Array.isArray(list)) throw new TypeError('Invalid local theme library');
  return list.slice(0, 50).map(draft => validateDraft(draft, catalog));
}
export function storeTheme(storage: DraftStorage, draft: ThemeDraft) {
  const next = validateDraft(draft, catalog);
  const library = savedThemes(storage).filter(item => item.name !== next.name);
  storage.setItem(storageKey + '.library', JSON.stringify([next, ...library].slice(0, 50)));
  storage.setItem(storageKey, JSON.stringify(next));
}

// Resolve inherited authoring values through canonical runtime aliases.
export function effectiveTokenValue(theme: ThemeDefinition, id: string, seen = new Set<string>()): string | undefined {
  if (seen.has(id)) return undefined;
  seen.add(id);
  const name = '--vf-' + id;
  const value = theme.variables[name];
  if (Object.hasOwn(theme.variables, name) && value !== undefined) {
    const reference = /^var\(--vf-([a-z0-9-]+)\)$/.exec(value)?.[1];
    return reference ? effectiveTokenValue(theme, reference, seen) : value;
  }
  const definition = definitions[name];
  if (definition?.reference?.startsWith('runtime.') && definition.emit === 'css-var') {
    return effectiveTokenValue(theme, definition.reference.slice('runtime.--vf-'.length), seen);
  }
  const entry = catalog[id];
  return entry && !entry.color ? entry.baseline : undefined;
}
