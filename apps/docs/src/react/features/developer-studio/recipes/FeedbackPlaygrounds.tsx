import { colors, tokens } from '@vyrnforge/react';
import { useState, useRef, type ComponentProps, type CSSProperties } from 'react';
import { Button } from '@vyrnforge/react/button';
import { Backdrop } from '@vyrnforge/react/backdrop';
import { StatusIndicator, type StatusIndicatorProps } from '@vyrnforge/react/status-indicator';
import { Alert, type AlertProps } from '@vyrnforge/react/alert';
import { Loading, LoadingIndicator, LoadingCustom, type LoadingProps, type LoadingIndicatorProps } from '@vyrnforge/react/loading';
import { Skeleton, type SkeletonProps } from '@vyrnforge/react/skeleton';
import { Progress } from '@vyrnforge/react/progress';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import loadingStudio from '../../../../../../../product/patterns/loading/docs/studio.json' with { type: 'json' };
import skeletonStudio from '../../../../../../../product/components/composition-primitives/skeleton/docs/studio.json' with { type: 'json' };
import progressStudio from '../../../../../../../product/components/composition-primitives/progress/docs/studio.json' with { type: 'json' };
import backdropStudio from '../../../../../../../product/components/composition-primitives/backdrop/docs/studio.json' with { type: 'json' };
import statusIndicatorStudio from '../../../../../../../product/components/composition-primitives/status-indicator/docs/studio.json' with { type: 'json' };
import alertStudio from '../../../../../../../product/components/composite-widgets/feedback/alert/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, attribute, content, markup, snippet } from './helpers.mjs';

import type { Configuration } from '../../../../../playground-config.mjs';
import type { StudioAdapter } from '../model.ts';
type PreviewProps = ComponentProps<StudioAdapter['Preview']>;
type LoadingConfig = Configuration & { presentation: 'indicator' | 'custom'; size: NonNullable<LoadingProps['size']>; variant: NonNullable<LoadingIndicatorProps['variant']> };
type SkeletonConfig = Configuration & Required<Pick<SkeletonProps, 'shape' | 'animation'>> & { width: number; height: number; customRadius: boolean; radius: number };
type ProgressConfig = Configuration & { label: string; indeterminate: boolean; value: number; max: number; thickness: number };
type BackdropConfig = Configuration & { hidden: boolean; opacity: number };
type StatusConfig = Configuration & { severity: NonNullable<StatusIndicatorProps['severity']> | 'neutral'; label: string };
type AlertConfig = Configuration & Required<Pick<AlertProps, 'severity' | 'variant' | 'announcement'>> & { heading: string; message: string; dismissible: boolean };

function LoadingPreview({ config: configuration }: PreviewProps) {
  const config = configuration as LoadingConfig;
  return <Loading {...(config.presentation === 'indicator' ? { size: config.size } : {})}>
    {config.presentation === 'custom' ? <LoadingCustom aria-hidden={true}>
      <svg width={32} height={32} viewBox="0 0 32 32"><circle cx={16} cy={16} r={12} fill="none" stroke="currentColor" strokeWidth={2} /></svg>
    </LoadingCustom> : <LoadingIndicator variant={config.variant} />}
  </Loading>;
}
export const loadingPlayground = {
  recipeUnit: 'pattern:loading',
  studio: true,
  compactPresets: true,
  previewEvents: false,
  ...bindStudioConfiguration(resolveStudioConfiguration(loadingStudio.configuration), {
    "size": { available: (c: Configuration) => c.presentation === 'indicator', hideWhenUnavailable: true },
    "variant": { available: (c: Configuration) => c.presentation === 'indicator', hideWhenUnavailable: true },
  }),
  Preview: LoadingPreview,
  source(configuration: Configuration) {
    const config = configuration as LoadingConfig;
    const part = config.presentation === 'custom' ? 'LoadingCustom' : 'LoadingIndicator';
    const body = config.presentation === 'custom'
      ? markup(part, ['aria-hidden={true}'], '<svg width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="none" stroke="currentColor" strokeWidth={2} /></svg>')
      : markup(part, [attribute('variant', config.variant, 'spinner')]);
    return snippet([importLine('Loading, ' + part, 'loading')], markup('Loading', [config.presentation === 'indicator' ? attribute('size', config.size, 'md') : ''], body));
  },
} satisfies StudioAdapter & { recipeUnit: string };

function skeletonStyle(config: SkeletonConfig): CSSProperties {
  return { inlineSize: config.width + 'px', blockSize: config.shape === 'circle' ? config.width + 'px' : config.height + 'px',
    ...(!config.customRadius || config.shape === 'circle' ? {} : { borderRadius: config.radius + 'px' }) };
}
export const skeletonPlayground = {
  recipeUnit: 'component:skeleton',
  studio: true,
  compactPresets: true,
  previewEvents: false,
  ...bindStudioConfiguration(resolveStudioConfiguration(skeletonStudio.configuration), {
    "height": { available: (c: Configuration) => c.shape !== 'circle', hideWhenUnavailable: true },
    "customRadius": { available: (c: Configuration) => c.shape !== 'circle', hideWhenUnavailable: true },
    "radius": { available: (c: Configuration) => c.shape !== 'circle' && c.customRadius === true, hideWhenUnavailable: true },
  }),
  Preview({ config: configuration }: PreviewProps) {
    const config = configuration as SkeletonConfig;
    return <Skeleton shape={config.shape} animation={config.animation} style={skeletonStyle(config)} />;
  },
  source(configuration: Configuration) {
    const config = configuration as SkeletonConfig;
    return snippet([importLine('Skeleton', 'skeleton')], markup('Skeleton', [
      attribute('shape', config.shape, 'line'), attribute('animation', config.animation, 'wave'),
      'style={' + JSON.stringify(skeletonStyle(config)) + '}']));
  },
} satisfies StudioAdapter & { recipeUnit: string };

export const progressPlayground = {
  recipeUnit: 'component:progress',
  studio: true,
  compactPresets: true,
  previewEvents: false,
  ...bindStudioConfiguration(resolveStudioConfiguration(progressStudio.configuration), {
    "max": { available: (c: Configuration) => !c.indeterminate, hideWhenUnavailable: true },
    "value": { available: (c: Configuration) => !c.indeterminate, hideWhenUnavailable: true, maxFor: (c: Configuration) => Number(c.max) },
  }),
  Preview({ config: configuration }: PreviewProps) {
    const config = configuration as ProgressConfig;
    return <Progress aria-label={config.label || 'Uploading file'} {...(config.indeterminate ? {} : { value: config.value, max: config.max })} style={{ blockSize: config.thickness + 'px' }} />;
  },
  source(configuration: Configuration) {
    const config = configuration as ProgressConfig;
    return snippet([importLine('Progress', 'progress')], markup('Progress', [
      attribute('aria-label', config.label || 'Uploading file'), config.indeterminate ? '' : attribute('value', config.value),
      config.indeterminate ? '' : 'max={' + config.max + '}', 'style={{ blockSize: "' + config.thickness + 'px" }}']));
  },
} satisfies StudioAdapter & { recipeUnit: string };

function BackdropPreview({ config: configuration }: PreviewProps) {
  const config = configuration as BackdropConfig;
  return <Flow gap="sm" style={{ inlineSize: 'min(100%, 24rem)' }}>
    <div style={{ position: 'relative', isolation: 'isolate', padding: tokens.space.md,
      border: '1px solid ' + colors.borderRequired, borderRadius: tokens.radius.surface }}>
      <Text as="p">Account summary</Text>
      <Button type="button" variant="secondary">View statement</Button>
      <Backdrop hidden={config.hidden} {...(config.hidden || config.opacity === 1 ? {} : { style: { opacity: config.opacity } })} />
    </div>
    <Text as="p" variant="body-sm">The scrim is visual-only; the underlying action is not disabled.</Text>
  </Flow>;
}
export const backdropPlayground = {
  recipeUnit: 'component:backdrop',
  studio: true,
  compactPresets: true,
  previewEvents: false,
  ...bindStudioConfiguration(resolveStudioConfiguration(backdropStudio.configuration), {
    opacity: { available: (c: Configuration) => !c.hidden, hideWhenUnavailable: true },
  }),
  Preview: BackdropPreview,
  source(configuration: Configuration) {
    const config = configuration as BackdropConfig;
    // A positioned containing block is necessary to demonstrate the local scrim.
    return snippet([importLine('Backdrop', 'backdrop'), importLine('Button', 'button')],
      markup('div', ['style={{ position: "relative", isolation: "isolate" }}'],
        '<Button type="button" variant="secondary">View statement</Button>\n' +
        markup('Backdrop', [flag('hidden', config.hidden), !config.hidden && config.opacity !== 1 ? 'style={{ opacity: ' + config.opacity + ' }}' : ''])));
  },
} satisfies StudioAdapter & { recipeUnit: string };

function StatusIndicatorPreview({ config: configuration }: PreviewProps) {
  const config = configuration as StatusConfig;
  return <StatusIndicator {...(config.severity === 'neutral' ? {} : { severity: config.severity })}>{label(config, 'Connected')}</StatusIndicator>;
}
export const statusIndicatorPlayground = {
  recipeUnit: 'component:status-indicator',
  studio: true,
  compactPresets: true,
  previewEvents: false,
  ...resolveStudioConfiguration(statusIndicatorStudio.configuration),
  Preview: StatusIndicatorPreview,
  source(configuration: Configuration) {
    const config = configuration as StatusConfig;
    return snippet([importLine('StatusIndicator', 'status-indicator')],
      markup('StatusIndicator', [attribute('severity', config.severity, 'neutral')], content(label(config, 'Connected'))));
  },
} satisfies StudioAdapter & { recipeUnit: string };
function AlertPreview({ config: configuration, report }: PreviewProps) {
  const config = configuration as AlertConfig;
  const [visible, setVisible] = useState(true);
  const restore = useRef<HTMLButtonElement>(null);
  return <Flow gap="sm" style={{ inlineSize: '100%' }}>
    {config.dismissible ? <Button ref={restore} type="button" variant="secondary" onClick={() => setVisible(true)}>Restore message</Button> : null}
    {visible || !config.dismissible ? <Alert severity={config.severity} variant={config.variant} announcement={config.announcement}
      {...(config.heading ? { heading: config.heading } : {})}
      {...(config.dismissible ? { dismiss: { label: 'Dismiss feedback', onDismiss: () => { setVisible(false); restore.current?.focus(); report?.('onDismiss'); } } } : {})}>
      {config.message || 'Your changes remain available.'}
    </Alert> : null}
  </Flow>;
}
export const alertPlayground = {
  recipeUnit: 'component:alert',
  studio: true,
  compactPresets: true,
  reportsValueChanges: true,
  ...resolveStudioConfiguration(alertStudio.configuration),
  Preview: AlertPreview,
  source(configuration: Configuration) {
    const config = configuration as AlertConfig;
    const jsx = markup('Alert', [attribute('severity', config.severity, 'informational'), attribute('variant', config.variant, 'subtle'),
      attribute('announcement', config.announcement, 'none'), config.heading ? attribute('heading', config.heading) : '',
      config.dismissible ? 'dismiss={{ label: "Dismiss feedback", onDismiss }}' : ''], content(config.message || 'Your changes remain available.'));
    return snippet([importLine('Alert', 'alert')], jsx, config.dismissible ? { signature: '{ onDismiss }: { onDismiss: () => void }' } : {});
  },
} satisfies StudioAdapter & { recipeUnit: string };
