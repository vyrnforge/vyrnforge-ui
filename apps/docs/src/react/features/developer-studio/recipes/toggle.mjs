import { createElement as h, useState } from 'react';
import { ToggleButton } from '@vyrnforge/react/toggle-button';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';
import { Icon } from '@vyrnforge/react/icon';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import togglebuttonStudio from '../../../../../../../product/components/interactive-controls/toggle-button/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, attribute, content, markup, snippet, iconImports, measurementSpecimen } from './helpers.mjs';

const toggleLabel = config => label(config, 'Bookmark article');
function ToggleSpecimen({ config, onPressedChange, initialPressed, specimenKey }) {
  const controlled = config.ownership === 'controlled';
  return measurementSpecimen(h(ToggleButton, {
    key: specimenKey,
    ...(controlled ? { pressed: config.pressed } : { defaultPressed: initialPressed }),
    size: config.size === 'inherit' ? undefined : config.size, disabled: config.disabled,
    onPressedChange,
    ...((config.artwork === 'icon only') ? { iconOnly: true, 'aria-label': toggleLabel(config) } : {}) },
    ...(config.artwork !== 'none' ? [h(Icon, { icon: bookmarkIcon, variant: config.pressed ? 'filled' : 'outlined' })] : []), ...((config.artwork === 'icon only') ? [] : [toggleLabel(config)])));
}
function UncontrolledTogglePreview({ config, update, report }) {
  // Preserve the native uncontrolled state on interaction. An external inspector
  // edit intentionally starts a fresh specimen with the new defaultPressed.
  const [snapshot, setSnapshot] = useState(() => ({ observed: config.pressed, initial: config.pressed, revision: 0 }));
  if (snapshot.observed !== config.pressed) {
    setSnapshot({ observed: config.pressed, initial: config.pressed, revision: snapshot.revision + 1 });
  }
  return h(ToggleSpecimen, { config, initialPressed: snapshot.initial, specimenKey: snapshot.revision,
    onPressedChange: pressed => {
      setSnapshot(previous => ({ ...previous, observed: pressed }));
      update('pressed', pressed);
      report?.('onPressedChange', { pressed });
    } });
}
function TogglePreview({ config, update, report }) {
  if (config.ownership === 'uncontrolled') return h(UncontrolledTogglePreview, { config, update, report });
  return h(ToggleSpecimen, { config,
    onPressedChange: pressed => { update('pressed', pressed); report?.('onPressedChange', { pressed }); } });
}
export const togglePlayground = {
  recipeUnit: 'component:toggle-button',
  studio: true,
  reportsValueChanges: true,
  measurementZoom: '2',
  measurementControls: () => ['size'],
  ...resolveStudioConfiguration(togglebuttonStudio.configuration),
  Preview: TogglePreview,
  source(config) {
    const controlled = config.ownership === 'controlled';
    const artwork = config.artwork !== 'none';
    const needsState = controlled || artwork;
    return snippet([...(needsState ? ["import { useState } from 'react';"] : []),
      importLine('ToggleButton', 'toggle-button'),
      ...(artwork ? iconImports('bookmarkIcon', 'bookmark') : [])],
    markup('ToggleButton', [controlled ? 'pressed={pressed}' : flag('defaultPressed', config.pressed),
      needsState ? 'onPressedChange={setPressed}' : '', attribute('size', config.size, 'inherit'),
      flag('disabled', config.disabled), flag('iconOnly', (config.artwork === 'icon only')),
      (config.artwork === 'icon only') ? attribute('aria-label', toggleLabel(config)) : ''],
    artwork ? '<Icon icon={bookmarkIcon} variant={pressed ? "filled" : "outlined"} />' + ((config.artwork === 'icon only') ? '' : '\n' + content(toggleLabel(config))) : content(toggleLabel(config))),
    needsState ? { setup: ['const [pressed, setPressed] = useState(' + config.pressed + ');'] } : {});
  },
};
