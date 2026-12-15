import { useState, type ComponentProps } from 'react';
import { ToggleButton, type ToggleButtonProps } from '@vyrnforge/react/toggle-button';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';
import { Icon } from '@vyrnforge/react/icon';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import togglebuttonStudio from '../../../../../../../product/components/interactive-controls/toggle-button/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, attribute, content, markup, iconImports, measurementSpecimen, nativeActionForm, nativeActionSource } from './helpers.tsx';

import type { Configuration } from '../../../../../playground-config.mjs';
import type { StudioAdapter } from '../model.ts';
type PreviewProps = ComponentProps<StudioAdapter['Preview']>;

type ToggleConfig = Configuration & {
  ownership: 'controlled' | 'uncontrolled';
  pressed: boolean;
  disabled: boolean;
  size: NonNullable<ToggleButtonProps['size']> | 'inherit';
  artwork: string;
  trailing: boolean;
  nativeType: NonNullable<ToggleButtonProps['type']>;
  label: string;
};
const toggleLabel = (config: ToggleConfig) => label(config, 'Bookmark article');
function ToggleSpecimen({ config, onPressedChange, initialPressed, specimenKey, report }: {
  config: ToggleConfig;
  onPressedChange: (pressed: boolean) => void;
  initialPressed?: boolean;
  specimenKey?: number;
  report?: PreviewProps['report'];
}) {
  const controlled = config.ownership === 'controlled';
  const artwork = <Icon icon={bookmarkIcon} variant={config.pressed ? 'filled' : 'outlined'} />;
  const action = measurementSpecimen(<ToggleButton key={specimenKey} type={config.nativeType}
    {...(controlled ? { pressed: config.pressed } : { defaultPressed: initialPressed ?? false })}
    {...(config.size === 'inherit' ? {} : { size: config.size })}
    disabled={config.disabled} onPressedChange={onPressedChange}
    {...(config.artwork === 'icon only' ? { iconOnly: true, 'aria-label': toggleLabel(config) } : {})}>
    {config.artwork !== 'none' && !(config.artwork === 'icon' && config.trailing) ? artwork : null}
    {config.artwork !== 'icon only' && toggleLabel(config)}
    {config.artwork === 'icon' && config.trailing ? artwork : null}
  </ToggleButton>);
  return nativeActionForm(config.nativeType,action,report);
}
function UncontrolledTogglePreview({ config: configuration, update, report }: PreviewProps) {
  const config = configuration as ToggleConfig;
  // Preserve uncontrolled state on interaction; an inspector edit creates a fresh specimen.
  const [snapshot, setSnapshot] = useState(() => ({ observed: config.pressed, initial: config.pressed, type: config.nativeType, revision: 0 }));
  if (snapshot.observed !== config.pressed || snapshot.type !== config.nativeType) {
    setSnapshot({ observed: config.pressed, initial: config.pressed, type: config.nativeType, revision: snapshot.revision + 1 });
  }
  return <ToggleSpecimen config={config} initialPressed={snapshot.initial} specimenKey={snapshot.revision} report={report}
    onPressedChange={pressed => {
      setSnapshot(previous => ({ ...previous, observed: pressed }));
      update('pressed', pressed);
      report?.('onPressedChange', { pressed });
    }} />;
}
function TogglePreview(props: PreviewProps) {
  const config = props.config as ToggleConfig;
  if (config.ownership === 'uncontrolled') return <UncontrolledTogglePreview {...props} />;
  return <ToggleSpecimen config={config} report={props.report} onPressedChange={pressed => {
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
  ...bindStudioConfiguration(resolveStudioConfiguration(togglebuttonStudio.configuration), {
    trailing:{available:(c:Configuration)=>c.artwork==='icon',hideWhenUnavailable:true},
  }),
  Preview: TogglePreview,
  source(configuration: Configuration) {
    const config = configuration as ToggleConfig;
    const controlled = config.ownership === 'controlled';
    const artwork = config.artwork !== 'none';
    const needsState = controlled || artwork;
    const icon = '<Icon icon={bookmarkIcon} variant={pressed ? "filled" : "outlined"} />';
    const action = markup('ToggleButton', [controlled ? 'pressed={pressed}' : flag('defaultPressed', config.pressed),
      needsState ? 'onPressedChange={setPressed}' : '', attribute('size', config.size, 'inherit'),
      attribute('type',config.nativeType,'button'),flag('disabled', config.disabled), flag('iconOnly', (config.artwork === 'icon only')),
      (config.artwork === 'icon only') ? attribute('aria-label', toggleLabel(config)) : ''],
      [artwork && !(config.artwork==='icon' && config.trailing)?icon:'',
        config.artwork==='icon only'?'':content(toggleLabel(config)),
        config.artwork==='icon' && config.trailing?icon:''].filter(Boolean).join('\n'));
    return nativeActionSource(config.nativeType,[...(needsState ? ["import { useState } from 'react';"] : []),
      importLine('ToggleButton','toggle-button'),...(artwork?iconImports('bookmarkIcon','bookmark'):[])],
      action,needsState?['const [pressed, setPressed] = useState(' + config.pressed + ');']:[]);
  },
} satisfies StudioAdapter & { recipeUnit: string };
