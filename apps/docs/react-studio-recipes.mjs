// Documentation-only executable recipes. Identity comes from the compiler,
// not from a page renderer or family-specific list.
import { additionalGuidePlaygrounds, loadingPlayground, buttonPlayground, checkboxPlayground, radioPlayground, switchPlayground, sliderPlayground, ratingPlayground, avatarPlayground, badgePlayground, chipPlayground, togglePlayground, dividerPlayground, listPlayground, skeletonPlayground, progressPlayground, backdropPlayground, statusIndicatorPlayground, alertPlayground, dialogPlayground, alertDialogPlayground, drawerPlayground, toastPlayground, tooltipPlayground, inputPlayground, textareaPlayground, textFieldPlayground, numberFieldPlayground, nativeSelectPlayground, selectPlayground, autocompletePlayground, sideNavPlayground, tabsPlayground, menuPlayground, menubarPlayground, contextMenuPlayground, textPlayground, codePlayground, kbdPlayground, iconPlayground, imagePlayground, layoutPlayground, toggleGroupPlayground } from './react-playground-adapters.mjs';
import { makeAppShellPlayground } from './react-app-shell-playground.mjs';
import { makePaginationPlayground } from './react-pagination-playground.mjs';

const recipes = Object.freeze({
  ...Object.fromEntries(Object.entries({
    ...additionalGuidePlaygrounds,
    'button': buttonPlayground,
    'checkbox': checkboxPlayground,
    'radio': radioPlayground,
    'switch': switchPlayground,
    'slider': sliderPlayground,
    'rating': ratingPlayground,
    'avatar': avatarPlayground,
    'badge': badgePlayground,
    'chip': chipPlayground,
    'toggle-button': togglePlayground,
    'divider': dividerPlayground,
    'list': listPlayground,
    'skeleton': skeletonPlayground,
    'progress': progressPlayground,
    'backdrop': backdropPlayground,
    'status-indicator': statusIndicatorPlayground,
    'alert': alertPlayground,
    'dialog': dialogPlayground,
    'alert-dialog': alertDialogPlayground,
    'drawer': drawerPlayground,
    'toast': toastPlayground,
    'tooltip': tooltipPlayground,
    'input': inputPlayground,
    'textarea': textareaPlayground,
    'text-field': textFieldPlayground,
    'number-field': numberFieldPlayground,
    'native-select': nativeSelectPlayground,
    'select': selectPlayground,
    'combobox': autocompletePlayground,
    'side-nav': sideNavPlayground,
    'tabs': tabsPlayground,
    'menu': menuPlayground,
    'menubar': menubarPlayground,
    'context-menu': contextMenuPlayground,
    'text': textPlayground,
    'code': codePlayground,
    'kbd': kbdPlayground,
    'icon': iconPlayground,
    'image': imagePlayground,
    'layout': layoutPlayground,
    'toggle-group': toggleGroupPlayground,
  }).map(([id, adapter]) => ['component:' + id, adapter])),
  'pattern:loading': loadingPlayground,
});
const factories = Object.freeze({
  'component:app-shell': model => makeAppShellPlayground(model.recipeInput),
  'component:pagination': model => makePaginationPlayground(model.recipeInput),
});

export function resolveStudioAdapter(model) {
  if (!model) return null;
  if (Object.hasOwn(factories, model.unit)) return factories[model.unit](model);
  const recipe = Object.hasOwn(recipes, model.unit) ? recipes[model.unit] : null;
  return recipe && model.configuration ? { ...recipe, ...model.configuration } : recipe;
}

export function hasStudioRecipe(unit) {
  return Object.hasOwn(recipes, unit) || Object.hasOwn(factories, unit);
}
