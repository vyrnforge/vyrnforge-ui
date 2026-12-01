import { createTheme, renderThemeCss, themeableColorRoles } from '@vyrnforge/web/theme';
import { runtimeTokenDefinitions, componentThemeTokens } from '../../tooling/tokens/source.mjs';
import { presets, modes, parseDraft } from './theme-studio-model.mjs';
import { brandRecipe, componentValueType, storageKey } from './theme-studio-recipe.mjs';

// Derive the accepted portable identifiers from the canonical source, not React aliases.
const colorIds = new Set(themeableColorRoles.map(role => 'color-' + role));
export const nativeCatalog = Object.fromEntries(
  [...new Set([...Object.keys(runtimeTokenDefinitions), ...componentThemeTokens])].map(name => {
    const id = name.slice(5);
    return [id, colorIds.has(id) ? { color:true } : { valueType:runtimeTokenDefinitions[name]?.type ?? componentValueType(id) }];
  }),
);
export function nativeThemeDefinitions(draft) {
  const preset = presets.find(p => p.id === draft.preset);
  const shades = { ...preset.shades, ...draft.paletteOverrides };
  return Object.fromEntries(modes.map(mode => {
    const recipe = brandRecipe({ palette:draft.preset, shades, shade:draft.shades[mode], appearance:mode, radius:draft.radius });
    const edits = Object.fromEntries(Object.entries(draft.overrides[mode]).map(([id,value]) => ['--vf-' + id,value]));
    return [mode, createTheme({ ...recipe, name:draft.name + '-' + mode, tokens:{ ...recipe.tokens,...edits } })];
  }));
}
export function readNativeTheme(storage) {
  const raw = storage.getItem(storageKey);
  return raw ? nativeThemeDefinitions(parseDraft(raw,nativeCatalog)) : null;
}
export function nativeThemeCss(theme) {
  return renderThemeCss(theme);
}
