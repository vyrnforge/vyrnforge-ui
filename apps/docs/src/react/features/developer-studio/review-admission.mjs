// Dedicated review URLs are an explicit publication decision.
export const reviewUnits = new Set(['component:button', 'component:toggle-button', 'component:toggle-group', 'component:split-button', 'pattern:button-group', 'component:text', 'component:combobox', 'component:dialog', 'component:slider', 'component:app-shell']);

// Guide workspaces follow the compiled catalog. Example-only patterns use
// the same workspace without registering an artificial component recipe.
export function compactStudioUnits(pages, hasRecipe) {
  const units = new Set();
  for (const { current } of pages) {
    // The standalone ColorPicker guide owns its independent preview controls.
    if (current.unit === 'component:color-picker') continue;
    if (hasRecipe(current.unit) || current.examples.length > 0) units.add(current.unit);
  }
  return units;
}
