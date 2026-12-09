import { createElement as h } from 'react';
import { ToggleButton } from '@vyrnforge/react/toggle-button';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';
import { Icon } from '@vyrnforge/react/icon';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import togglebuttonStudio from '../../../../../../../product/components/interactive-controls/toggle-button/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, attribute, content, markup, snippet, iconImports, measurementSpecimen } from './helpers.mjs';

const toggleLabel = config => label(config, 'Bookmark article');
function TogglePreview({ config, update, report }) {
  return measurementSpecimen(h(ToggleButton, { pressed: config.pressed, size: config.size === 'inherit' ? undefined : config.size, disabled: config.disabled,
    onPressedChange: pressed => { update('pressed', pressed); report?.('onPressedChange', { pressed }); },
    ...((config.artwork === 'icon only') ? { iconOnly: true, 'aria-label': toggleLabel(config) } : {}) },
    ...(config.artwork !== 'none' ? [h(Icon, { icon: bookmarkIcon, variant: config.pressed ? 'filled' : 'outlined' })] : []), ...((config.artwork === 'icon only') ? [] : [toggleLabel(config)])));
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
    const controlled = config.artwork !== 'none';
    return snippet([...(controlled ? ["import { useState } from 'react';"] : []),
      importLine('ToggleButton', 'toggle-button'),
      ...(controlled ? iconImports('bookmarkIcon', 'bookmark') : [])],
    markup('ToggleButton', [controlled ? 'pressed={pressed}' : flag('defaultPressed', config.pressed),
      controlled ? 'onPressedChange={setPressed}' : '', attribute('size', config.size, 'inherit'),
      flag('disabled', config.disabled), flag('iconOnly', (config.artwork === 'icon only')),
      (config.artwork === 'icon only') ? attribute('aria-label', toggleLabel(config)) : ''],
    controlled ? '<Icon icon={bookmarkIcon} variant={pressed ? "filled" : "outlined"} />' + ((config.artwork === 'icon only') ? '' : '\n' + content(toggleLabel(config))) : content(toggleLabel(config))),
    controlled ? { setup: ['const [pressed, setPressed] = useState(' + config.pressed + ');'] } : {});
  },
};
