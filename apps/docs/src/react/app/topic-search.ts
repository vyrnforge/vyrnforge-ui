import type { Topic } from './page-model.ts';
// Optional presentation aliases and search vocabulary are not a route inventory.
// All discoverable product topics come from the compiler's rendered catalog.
const topicAliases: Record<string,string> = {
  "component:toggle-button": "ToggleButton",
  "component:toggle-group": "ToggleGroup",
  "component:text-field": "TextField",
  "component:number-field": "NumberField",
  "component:native-select": "NativeSelect",
  "component:combobox": "Combobox / Autocomplete",
  "component:app-shell": "AppShell",
  "component:side-nav": "SideNav",
  "component:context-menu": "ContextMenu",
  "component:alert-dialog": "AlertDialog",
};
const topicSearchHints: Record<string, { guide?: string; api?: string }> = {
  "component:button": {"guide":"button family usage accessibility examples state","api":"button props reference public"},
  "pattern:button-group": {"guide":"joined horizontal vertical icon separate commands composition"},
  "component:toggle-button": {"guide":"toggle button pressed state independent","api":"togglebutton props aria-pressed controlled size"},
  "component:toggle-group": {"guide":"toggle group exclusive multiple selected pressed choices","api":"toggle group root item type value onValueChange"},
  "component:layout": {"guide":"flow autogrid grid responsive spacing layout wrap inline block JSX divider separator thematic hr css border","api":"flowprops autogridprops as minitemsize ref gap"},
  "component:divider": {"guide":"divider separator straight horizontal divider vertical divider divider text alignment horizontal divider with text vertical divider with text line visual border label text content start center end align alignment horizontal text vertical-rl top-to-bottom bottom-to-top textDirection rotate","api":"dividerprops dividerorientation span visual css ref"},
  "component:list": {"guide":"rich semantic list rows ordered unordered native markers divided bordered avatar actions density spacing","api":"listprops listitemprops listvariant listsize listspacing listmarker"},
  "component:icon": {"guide":"icon usage svg custom icondefinition createSvgIcon accessibility outlined filled shape size colors currentColor JSX tags","api":"iconprops SVGAttributes definition variant shape size label types"},
  "component:image": {"guide":"image img responsive alt decorative caption figure native JSX","api":"imageprops img loading decoding srcset sizes ref types"},
  "component:status-indicator": {"guide":"status dot label semantic success warning error","api":"StatusIndicatorProps"},
  "component:alert": {"guide":"persistent feedback message severity announcement action dismiss","api":"AlertProps FeedbackSeverity AlertAnnouncement"},
  "component:dialog": {"guide":"feedback dialog native composition"},
  "component:alert-dialog": {"guide":"feedback alert-dialog native composition"},
  "component:drawer": {"guide":"feedback drawer native composition"},
  "component:toast": {"guide":"feedback toast native composition"},
  "component:tooltip": {"guide":"supplementary help hover focus anchor placement"},
  "pattern:banner": {"guide":"feedback banner native composition"},
  "pattern:empty-state": {"guide":"feedback empty-state native composition"},
  "pattern:inline-feedback": {"guide":"feedback inline-feedback native composition"},
  "pattern:feedback-composition": {"guide":"feedback feedback-composition native composition"},
  "component:backdrop": {"guide":"scrim loading overlay native dialog backdrop decorative region","api":"BackdropProps hidden style ref"},
  "pattern:loading": {"guide":"progress loading spinner dots bars pulse skeleton placeholder custom async","api":"LoadingProgress LoadingIndicator LoadingPlaceholder native progress"},
  "component:chip": {"guide":"chip tag compact label filter clickable removable dismiss selected avatar icon","api":"chipprops selected onremove removelabel ref"},
  "component:badge": {"guide":"badge label count dot status contextual visual tone shape pill neutral accent danger","api":"badgeprops badgeappearance badgetone badgedot"},
  "component:avatar": {"guide":"avatar initials profile photo image user account fallback portrait accessible circle size","api":"avatarprops avatarsize src initials name decorative loading native image error ref"},
  "component:checkbox": {"guide":"native selection form checked required reset","api":"React props native input ref"},
  "component:radio": {"guide":"native selection form checked required reset","api":"React props native input ref"},
  "component:switch": {"guide":"native selection form checked required reset","api":"React props native input ref"},
  "component:slider": {"guide":"range numeric volume marks tooltip vertical step value","api":"React props native input ref"},
  "component:rating": {"guide":"native selection form checked required reset","api":"React props native input ref"},
  "pattern:checkbox-group": {"guide":"native selection form checked required reset","api":"React props native input ref"},
  "pattern:radio-group": {"guide":"native selection form checked required reset","api":"React props native input ref"},
  "component:input": {"guide":"forms native input textarea labels help validation theme typography adornments","api":"public React field props"},
  "component:textarea": {"guide":"forms native input textarea labels help validation theme typography adornments","api":"public React field props"},
  "component:text-field": {"guide":"forms native input textarea labels help validation theme typography adornments","api":"public React field props"},
  "component:number-field": {"guide":"forms native input textarea labels help validation theme typography adornments","api":"public React field props"},
  "component:native-select": {"guide":"forms native input textarea labels help validation theme typography adornments","api":"public React field props"},
  "component:select": {"guide":"forms native input textarea labels help validation theme typography adornments","api":"public React field props"},
  "component:combobox": {"guide":"forms native input textarea labels help validation theme typography adornments","api":"public React field props"},
  "component:text": {"guide":"react typography text live JSX preview example semantics","api":"react text props types public entrypoint"},
  "component:code": {"guide":"react typography code live JSX preview example semantics","api":"react code props types public entrypoint"},
  "component:kbd": {"guide":"react typography kbd live JSX preview example semantics","api":"react kbd props types public entrypoint"},
};
export function topicTitle(topic: Topic, navigation = false) {
  const title = topicAliases[topic.unit] ?? topic.title;
  return topic.pageKind === 'api' ? title + (navigation && topic.apiOnly ? ' (API only)' : ' API') : title;
}
export function topicSearchEntry(topic: Topic) {
  return {
    title: topicTitle(topic), href: topic.href,
    keywords: topic.keywords + ' ' + (topicSearchHints[topic.unit]?.[topic.pageKind === 'api' ? 'api' : 'guide'] ?? ''),
  };
}

