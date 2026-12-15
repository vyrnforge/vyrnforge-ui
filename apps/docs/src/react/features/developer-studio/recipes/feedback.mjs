import { colors, tokens } from '@vyrnforge/react';
import { createElement as h, useState, useRef } from 'react';
import { Button } from '@vyrnforge/react/button';
import { Backdrop } from '@vyrnforge/react/backdrop';
import { StatusIndicator } from '@vyrnforge/react/status-indicator';
import { Alert } from '@vyrnforge/react/alert';
import { Loading, LoadingIndicator, LoadingCustom } from '@vyrnforge/react/loading';
import { Skeleton } from '@vyrnforge/react/skeleton';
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

function LoadingPreview({ config }) {
  return h(Loading, config.presentation === 'indicator' ? { size: config.size } : {},
    config.presentation === 'custom'
      ? h(LoadingCustom, { 'aria-hidden': true }, h('svg', { width: 32, height: 32, viewBox: '0 0 32 32' },
        h('circle', { cx: 16, cy: 16, r: 12, fill: 'none', stroke: 'currentColor', strokeWidth: 2 })))
      : h(LoadingIndicator, { variant: config.variant }));
}
export const loadingPlayground = {
  recipeUnit: 'pattern:loading',
  studio: true,
  compactPresets: true,
  previewEvents: false,
  ...bindStudioConfiguration(resolveStudioConfiguration(loadingStudio.configuration), {
    "size": { available: c => c.presentation === 'indicator', hideWhenUnavailable: true },
    "variant": { available: c => c.presentation === 'indicator', hideWhenUnavailable: true },
  }),
  Preview: LoadingPreview,
  source(config) {
    const part = config.presentation === 'custom' ? 'LoadingCustom' : 'LoadingIndicator';
    const body = config.presentation === 'custom'
      ? markup(part, ['aria-hidden={true}'], '<svg width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="none" stroke="currentColor" strokeWidth={2} /></svg>')
      : markup(part, [attribute('variant', config.variant, 'spinner')]);
    return snippet([importLine('Loading, ' + part, 'loading')], markup('Loading', [config.presentation === 'indicator' ? attribute('size', config.size, 'md') : ''], body));
  },
};

function skeletonStyle(config) {
  return { inlineSize: config.width + 'px', blockSize: config.shape === 'circle' ? config.width + 'px' : config.height + 'px',
    ...(!config.customRadius || config.shape === 'circle' ? {} : { borderRadius: config.radius + 'px' }) };
}
export const skeletonPlayground = {
  recipeUnit: 'component:skeleton',
  studio: true,
  compactPresets: true,
  previewEvents: false,
  ...bindStudioConfiguration(resolveStudioConfiguration(skeletonStudio.configuration), {
    "height": { available: c => c.shape !== 'circle', hideWhenUnavailable: true },
    "customRadius": { available: c => c.shape !== 'circle', hideWhenUnavailable: true },
    "radius": { available: c => c.shape !== 'circle' && c.customRadius, hideWhenUnavailable: true },
  }),
  Preview: ({ config }) => h(Skeleton, { shape: config.shape, animation: config.animation, style: skeletonStyle(config) }),
  source(config) {
    return snippet([importLine('Skeleton', 'skeleton')], markup('Skeleton', [
      attribute('shape', config.shape, 'line'), attribute('animation', config.animation, 'wave'),
      'style={' + JSON.stringify(skeletonStyle(config)) + '}']));
  },
};

export const progressPlayground = {
  recipeUnit: 'component:progress',
  studio: true,
  compactPresets: true,
  previewEvents: false,
  ...bindStudioConfiguration(resolveStudioConfiguration(progressStudio.configuration), {
    "max": { available: c => !c.indeterminate, hideWhenUnavailable: true },
    "value": { available: c => !c.indeterminate, hideWhenUnavailable: true, maxFor: c => Number(c.max) },
  }),
  Preview: ({ config }) => h(Progress, { 'aria-label': config.label || 'Uploading file',
    value: config.indeterminate ? undefined : config.value, max: config.indeterminate ? undefined : config.max, style: { blockSize: config.thickness + 'px' } }),
  source(config) {
    return snippet([importLine('Progress', 'progress')], markup('Progress', [
      attribute('aria-label', config.label || 'Uploading file'), config.indeterminate ? '' : attribute('value', config.value),
      config.indeterminate ? '' : 'max={' + config.max + '}', 'style={{ blockSize: "' + config.thickness + 'px" }}']));
  },
};

function BackdropPreview({ config }) {
  return h(Flow, { gap: 'sm', style: { inlineSize: 'min(100%, 24rem)' } },
    h('div', { style: { position: 'relative', isolation: 'isolate', padding: tokens.space.md,
      border: '1px solid ' + colors.borderRequired, borderRadius: tokens.radius.surface } },
      h(Text, { as: 'p' }, 'Account summary'),
      h(Button, { type: 'button', variant: 'secondary' }, 'View statement'),
      h(Backdrop, { hidden: config.hidden, ...(config.hidden || config.opacity === 1 ? {} : { style: { opacity: config.opacity } }) })),
    h(Text, { as: 'p', variant: 'body-sm' }, 'The scrim is visual-only; the underlying action is not disabled.'));
}
export const backdropPlayground = {
  recipeUnit: 'component:backdrop',
  studio: true,
  compactPresets: true,
  previewEvents: false,
  ...bindStudioConfiguration(resolveStudioConfiguration(backdropStudio.configuration), {
    opacity: { available: c => !c.hidden, hideWhenUnavailable: true },
  }),
  Preview: BackdropPreview,
  source(config) {
    // A positioned containing block is necessary to demonstrate the local scrim.
    return snippet([importLine('Backdrop', 'backdrop'), importLine('Button', 'button')],
      markup('div', ['style={{ position: "relative", isolation: "isolate" }}'],
        '<Button type="button" variant="secondary">View statement</Button>\n' +
        markup('Backdrop', [flag('hidden', config.hidden), !config.hidden && config.opacity !== 1 ? 'style={{ opacity: ' + config.opacity + ' }}' : ''])));
  },
};

function StatusIndicatorPreview({ config }) {
  return h(StatusIndicator, { severity: config.severity === 'neutral' ? undefined : config.severity }, label(config, 'Connected'));
}
export const statusIndicatorPlayground = {
  recipeUnit: 'component:status-indicator',
  studio: true,
  compactPresets: true,
  previewEvents: false,
  ...resolveStudioConfiguration(statusIndicatorStudio.configuration),
  Preview: StatusIndicatorPreview,
  source(config) {
    return snippet([importLine('StatusIndicator', 'status-indicator')],
      markup('StatusIndicator', [attribute('severity', config.severity, 'neutral')], content(label(config, 'Connected'))));
  },
};
function AlertPreview({ config, report }) {
  const [visible, setVisible] = useState(true);
  const restore = useRef(null);
  return h(Flow, { gap: 'sm', style: { inlineSize: '100%' } },
    config.dismissible ? h(Button, { ref: restore, type: 'button', variant: 'secondary', onClick: () => setVisible(true) }, 'Restore message') : null,
    visible || !config.dismissible ? h(Alert, { severity: config.severity, variant: config.variant, announcement: config.announcement,
      heading: config.heading || undefined,
      dismiss: config.dismissible ? { label: 'Dismiss feedback', onDismiss: () => { setVisible(false); restore.current?.focus(); report?.('onDismiss'); } } : undefined },
      config.message || 'Your changes remain available.') : null);
}
export const alertPlayground = {
  recipeUnit: 'component:alert',
  studio: true,
  compactPresets: true,
  reportsValueChanges: true,
  ...resolveStudioConfiguration(alertStudio.configuration),
  Preview: AlertPreview,
  source(config) {
    const jsx = markup('Alert', [attribute('severity', config.severity, 'informational'), attribute('variant', config.variant, 'subtle'),
      attribute('announcement', config.announcement, 'none'), config.heading ? attribute('heading', config.heading) : '',
      config.dismissible ? 'dismiss={{ label: "Dismiss feedback", onDismiss }}' : ''], content(config.message || 'Your changes remain available.'));
    return snippet([importLine('Alert', 'alert')], jsx, config.dismissible ? { signature: '{ onDismiss }: { onDismiss: () => void }' } : {});
  },
};
