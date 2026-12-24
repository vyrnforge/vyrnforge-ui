import { useState } from 'react';
import { Button, Fab, type ButtonProps, type FabProps } from '@vyrnforge/react/button';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';
import { Icon } from '@vyrnforge/react/icon';
import { Flow, Float, type FloatProps } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import {
  importLine,
  label,
  flag,
  attribute,
  content,
  markup,
  iconImports,
  measurementSpecimen,
  type Configuration,
  type PreviewProps,
} from '../../../../../tooling/studio/authoring.tsx';
import { nativeActionForm, nativeActionSource } from '../../studio/native-action-form.tsx';

type ButtonConfig = Configuration &
  Required<Pick<ButtonProps, 'variant' | 'tone' | 'shape' | 'width' | 'elevation' | 'loading' | 'iconOnly'>> & {
    label: string;
    nativeType: NonNullable<ButtonProps['type']>;
    size: NonNullable<ButtonProps['size']> | 'inherit';
    leading: boolean;
    trailing: boolean;
    disabled: boolean;
    ariaDisabled: boolean;
    presentation: 'button' | 'fab';
    fabSize: 'sm' | 'md' | 'lg';
    fabVariant: NonNullable<FabProps['variant']>;
    fabShape: NonNullable<FabProps['shape']>;
    fabElevation: NonNullable<FabProps['elevation']> | 'default';
    extended: boolean;
    placement: NonNullable<FloatProps['placement']> | 'inline';
    offset: string;
  };

function buttonProps(config: ButtonConfig) {
  const { variant, tone, shape, width, elevation, disabled, loading, iconOnly, size } = config;
  return {
    type: config.nativeType,
    variant,
    tone,
    shape,
    width,
    elevation,
    disabled,
    loading,
    iconOnly,
    ...(size === 'inherit' ? {} : { size }),
    ...(config.ariaDisabled && { 'aria-disabled': true }),
    ...(iconOnly && { 'aria-label': label(config, 'Save changes') }),
  } satisfies ButtonProps;
}

function buttonSpecimen(config: ButtonConfig, activate: () => void, full: boolean) {
  const artwork = <Icon icon={bookmarkIcon} />;
  return measurementSpecimen(
    <Button
      {...buttonProps(config)}
      onClick={activate}
      leading={!config.iconOnly && config.leading ? artwork : undefined}
      trailing={!config.iconOnly && config.trailing ? artwork : undefined}
    >
      {config.iconOnly ? artwork : label(config, 'Save changes')}
    </Button>,
    'div',
    full,
  );
}

function ButtonPreview({ config: configuration, report }: PreviewProps) {
  const config = configuration as ButtonConfig;
  const [count, setCount] = useState(0);
  const activate = () => {
    setCount((n) => n + 1);
    report?.('onClick', { presentation: config.presentation });
  };
  const floating = config.presentation === 'fab';
  const full = config.width === 'full' && !config.iconOnly;
  const action = floating ? fabSpecimen(config, activate) : buttonSpecimen(config, activate, full);
  const style = floating ? { inlineSize: '100%', minInlineSize: 0 } : full ? { inlineSize: '100%' } : undefined;

  return (
    <Flow align="center" gap="sm" style={style}>
      {nativeActionForm(config.nativeType, action, report)}
      <Text role="status" variant="body-sm" tone="secondary">
        {count ? 'Activations: ' + count : ''}
      </Text>
    </Flow>
  );
}

function buttonSource(config: ButtonConfig) {
  const props = buttonProps(config);
  const icon = '<Icon icon={bookmarkIcon} />';
  const action = markup(
    'Button',
    [
      attribute('type', props.type),
      attribute('variant', props.variant),
      attribute('tone', props.tone),
      attribute('size', props.size),
      attribute('shape', props.shape, 'rounded'),
      attribute('width', props.width, 'auto'),
      attribute('elevation', props.elevation, 'none'),
      flag('disabled', props.disabled),
      flag('loading', props.loading),
      flag('iconOnly', props.iconOnly),
      attribute('aria-label', props['aria-label']),
      props['aria-disabled'] && 'aria-disabled="true"',
      !props.iconOnly && config.leading && 'leading={' + icon + '}',
      !props.iconOnly && config.trailing && 'trailing={' + icon + '}',
    ],
    props.iconOnly ? icon : content(label(config, 'Save changes')),
    { multilineChildren: true },
  );
  const artwork = props.iconOnly || config.leading || config.trailing;
  return nativeActionSource(
    config.nativeType,
    [importLine('Button', 'button'), ...(artwork ? iconImports('bookmarkIcon', 'bookmark') : [])],
    action,
  );
}

const buttonOnly = { hideWhenUnavailable: true, available: (c: Configuration) => c.presentation === 'button' };
const fabOnly = { hideWhenUnavailable: true, available: (c: Configuration) => c.presentation === 'fab' };
export default {
  studio: true,
  railPresentation: {
    field: 'presentation',
    value: 'fab',
    id: 'fab',
    presetLabel: 'FAB',
    initialValues: { presentation: 'fab', label: 'Save bookmark', placement: 'bottom-end' },
    purpose: 'Floating action button presentation',
  },
  measurementZoom: '2',
  measurementControls: (c: Configuration) =>
    c.presentation === 'fab' ? ['fabVariant', 'fabSize'] : ['variant', 'size'],
  measurementToggles: (c: Configuration) =>
    c.presentation === 'fab' || c.iconOnly
      ? []
      : [{ key: 'leading', on: true, off: false, label: 'Icon', accessibleLabel: 'Measurement inline icon' }],
  configurationRules: {
    variant: buttonOnly,
    size: buttonOnly,
    fabSize: fabOnly,
    shape: buttonOnly,
    width: buttonOnly,
    elevation: buttonOnly,
    fabElevation: fabOnly,
    iconOnly: buttonOnly,
    fabVariant: fabOnly,
    fabShape: fabOnly,
    extended: fabOnly,
    placement: fabOnly,
    offset: { ...fabOnly, available: (c: Configuration) => fabOnly.available(c) && c.placement !== 'inline' },
    leading: { ...buttonOnly, available: (c: Configuration) => buttonOnly.available(c) && !c.iconOnly },
    trailing: {
      ...buttonOnly,
      available: (c: Configuration) => (fabOnly.available(c) ? Boolean(c.extended) : !c.iconOnly),
    },
  },
  Preview: ButtonPreview,
  source(configuration: Configuration) {
    const config = configuration as ButtonConfig;
    return config.presentation === 'fab' ? fabSource(config) : buttonSource(config);
  },
} as const;

function fabProps(config: ButtonConfig) {
  return {
    size: config.fabSize,
    type: config.nativeType,
    variant: config.fabVariant,
    shape: config.fabShape,
    tone: config.tone,
    extended: config.extended,
    loading: config.loading,
    disabled: config.disabled,
    ...(config.fabElevation !== 'default' && { elevation: config.fabElevation }),
    ...(config.ariaDisabled && { 'aria-disabled': true }),
    ...(!config.extended && { 'aria-label': label(config, 'Save bookmark') }),
  } satisfies FabProps;
}

function fabSpecimen(config: ButtonConfig, activate: () => void) {
  const name = label(config, 'Save bookmark');
  const props = fabProps(config);
  const action = (
    <Fab {...props} onClick={activate}>
      {config.trailing && props.extended ? name : null}
      <Icon icon={bookmarkIcon} />
      {!config.trailing && props.extended ? name : null}
    </Fab>
  );
  const specimen = measurementSpecimen(action);
  if (config.placement === 'inline') return specimen;
  return (
    <div style={{ position: 'relative', minBlockSize: '12rem', inlineSize: '100%', border: '1px solid currentColor' }}>
      <Float placement={config.placement} blockOffset={config.offset} inlineOffset={config.offset}>
        {specimen}
      </Float>
    </div>
  );
}

function fabSource(config: ButtonConfig) {
  const props = fabProps(config);
  const name = label(config, 'Save bookmark');
  const artwork = '<Icon icon={bookmarkIcon} />';
  const children = config.extended
    ? config.trailing
      ? content(name) + '\n' + artwork
      : artwork + '\n' + content(name)
    : artwork;
  const action = markup(
    'Fab',
    [
      attribute('type', props.type, 'button'),
      attribute('size', props.size, 'md'),
      attribute('variant', props.variant, 'primary'),
      attribute('shape', props.shape, 'rounded'),
      attribute('tone', props.tone, 'accent'),
      attribute('elevation', props.elevation),
      flag('extended', props.extended),
      props['aria-disabled'] && 'aria-disabled="true"',
      flag('disabled', props.disabled),
      flag('loading', props.loading),
      attribute('aria-label', props['aria-label']),
    ],
    children,
  );
  const imports = [importLine('Fab', 'button'), ...iconImports('bookmarkIcon', 'bookmark')];
  if (config.placement === 'inline') return nativeActionSource(config.nativeType, imports, action);
  return nativeActionSource(
    config.nativeType,
    [...imports, importLine('Float', 'layout')],
    markup(
      'div',
      ['style={{ position: "relative", minHeight: "12rem" }}'],
      markup(
        'Float',
        [
          attribute('placement', config.placement, 'bottom-end'),
          attribute('blockOffset', config.offset, '1rem'),
          attribute('inlineOffset', config.offset, '1rem'),
        ],
        action,
      ),
    ),
  );
}
