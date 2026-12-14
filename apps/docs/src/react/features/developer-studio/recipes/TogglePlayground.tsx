import { useState, type ComponentProps } from 'react';
import { ToggleButton, type ToggleButtonProps } from '@vyrnforge/react/toggle-button';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';
import { Icon } from '@vyrnforge/react/icon';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import togglebuttonStudio from '../../../../../../../product/components/interactive-controls/toggle-button/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, attribute, content, markup, snippet, iconImports, measurementSpecimen } from './helpers.mjs';

import type { Configuration } from '../../../../../playground-config.mjs';
import type { StudioAdapter } from '../model.ts';
type PreviewProps = ComponentProps<StudioAdapter['Preview']>;

type ToggleConfig = Configuration & {
  ownership: 'controlled' | 'uncontrolled';
  pressed: boolean;
  disabled: boolean;
  size: NonNullable<ToggleButtonProps['size']> | 'inherit';
  artwork: string;
  label: string;
};
const toggleLabel = (config: ToggleConfig) => label(config, 'Bookmark article');
function ToggleSpecimen({ config, onPressedChange, initialPressed, specimenKey }: {
  config: ToggleConfig;
  onPressedChange: (pressed: boolean) => void;
  initialPressed?: boolean;
  specimenKey?: number;
}) {
  const controlled = config.ownership === 'controlled';
  return measurementSpecimen(<ToggleButton key={specimenKey}
    {...(controlled ? { pressed: config.pressed } : { defaultPressed: initialPressed ?? false })}
    {...(config.size === 'inherit' ? {} : { size: config.size })}
    disabled={config.disabled} onPressedChange={onPressedChange}
    {...(config.artwork === 'icon only' ? { iconOnly: true, 'aria-label': toggleLabel(config) } : {})}>
    {config.artwork !== 'none' && <Icon icon={bookmarkIcon} variant={config.pressed ? 'filled' : 'outlined'} />}
    {config.artwork !== 'icon only' && toggleLabel(config)}
  </ToggleButton>);
}
function UncontrolledTogglePreview({ config: configuration, update, report }: PreviewProps) {
  const config = configuration as ToggleConfig;
  // Preserve uncontrolled state on interaction; an inspector edit creates a fresh specimen.
  const [snapshot, setSnapshot] = useState(() => ({ observed: config.pressed, initial: config.pressed, revision: 0 }));
  if (snapshot.observed !== config.pressed) {
    setSnapshot({ observed: config.pressed, initial: config.pressed, revision: snapshot.revision + 1 });
  }
  return <ToggleSpecimen config={config} initialPressed={snapshot.initial} specimenKey={snapshot.revision}
    onPressedChange={pressed => {
      setSnapshot(previous => ({ ...previous, observed: pressed }));
      update('pressed', pressed);
      report?.('onPressedChange', { pressed });
    }} />;
}
function TogglePreview(props: PreviewProps) {
  const config = props.config as ToggleConfig;
  if (config.ownership === 'uncontrolled') return <UncontrolledTogglePreview {...props} />;
  return <ToggleSpecimen config={config} onPressedChange={pressed => {
    props.update('pressed', pressed);
    props.report?.('onPressedChange', { pressed });
  }} />;
}
export const togglePlayground = {
  recipeUnit: 'component:toggle-button',
  studio: true,
  reportsValueChanges: true,
  measurementZoom: '2',
  measurementControls: () => ['size'],
  ...resolveStudioConfiguration(togglebuttonStudio.configuration),
  Preview: TogglePreview,
  source(configuration: Configuration) {
    const config = configuration as ToggleConfig;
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
} satisfies StudioAdapter & { recipeUnit: string };
