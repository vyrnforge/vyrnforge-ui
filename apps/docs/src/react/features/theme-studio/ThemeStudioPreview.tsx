import { useId, useState } from 'react';
import { tokens, type ThemeDefinition } from '@vyrnforge/react';
import { DraftPreviewScope } from '../../shared/preview/DraftPreviewScope.tsx';
import { Text } from '@vyrnforge/react/text';
import { Flow } from '@vyrnforge/react/layout';
import { Button } from '@vyrnforge/react/button';
import { Alert } from '@vyrnforge/react/alert';
import { Progress } from '@vyrnforge/react/progress';
import { Skeleton } from '@vyrnforge/react/skeleton';
import { TooltipRoot, TooltipTrigger, TooltipContent } from '@vyrnforge/react/tooltip';
import { Rating } from '@vyrnforge/react/rating';
import { TextField } from '@vyrnforge/react/text-field';
import { NumberField } from '@vyrnforge/react/number-field';
import { Checkbox } from '@vyrnforge/react/checkbox';
import { Radio } from '@vyrnforge/react/radio';
import { Slider } from '@vyrnforge/react/slider';
import { ContextPreview, WorkspaceNavigation } from './ThemeStudioSamples.tsx';
import type { PreviewView } from './preview-model.ts';

export function PreviewScene({ theme, view, component = 'Button', direction = 'ltr', density = 'comfortable', viewport = 'auto' }: {
  theme: ThemeDefinition;
  view: PreviewView;
  component?: string;
  direction?: 'ltr' | 'rtl';
  density?: 'comfortable' | 'compact';
  viewport?: 'auto' | 'mobile';
}) {
  const [feedback, setFeedback] = useState('');
  const [email, setEmail] = useState('hello@example.com');
  const [optedIn, setOptedIn] = useState(true);
  const [amount, setAmount] = useState(72);
  const radioGroup = useId();
  const [selectedArea, setSelectedArea] = useState('Overview');
  const [delivery, setDelivery] = useState('email');
  return <DraftPreviewScope as="section" theme={theme}
    {...(viewport === 'mobile' ? { style: { maxInlineSize: '320px', inlineSize: '100%', justifySelf: 'center' } } : {})}
    dir={direction} data-vf-density={density} className="vf-docs-studio-scene"
    aria-label={theme.appearance + ' theme preview'} data-vf-docs-theme-preview={theme.appearance}>
    <div className="vf-docs-studio-scene-header">
      <span className="vf-docs-studio-scene-mark" aria-hidden="true">V</span>
      <Text as="strong" variant="label-md">VyrnForge</Text>
      <Text as="span" className="vf-docs-studio-scene-meta">{theme.appearance + ' appearance'}</Text>
    </div>
    {['colors','typography','spacing','sizing','shape','elevation','motion','components'].includes(view)
      ? <ContextPreview view={view} component={component} />
      : view === 'dashboard'
      ? <div className="vf-docs-studio-scene-body">
      <WorkspaceNavigation selected={selectedArea} onSelect={setSelectedArea} destination={radioGroup + '-workspace'} />
      <Text as="p" variant="body-sm" tone="secondary">{selectedArea + ' / This month'}</Text>
      <Text as="h3" variant="heading-md" id={radioGroup + '-workspace'}>Design with confidence</Text>
      <Text as="p" tone="secondary">The same tokens style actions, surfaces, text and focus states.</Text>
      <div className="vf-docs-studio-stats">
        <div className="vf-docs-studio-stat">
          <Text as="span" variant="body-sm" tone="secondary">Projects</Text>
          <Text as="strong" variant="heading-md">24</Text>
          <Text as="span" className="vf-docs-studio-stat-accent">+12.8% this month</Text>
        </div>
        <div className="vf-docs-studio-stat">
          <Text as="span" variant="body-sm" tone="secondary">Completed</Text>
          <Text as="strong" variant="heading-md">86%</Text>
          <Text as="span" variant="body-sm" tone="secondary">On schedule</Text>
        </div>
      </div>
      <div className="vf-docs-studio-inline-actions">
        <Button type="button" variant="primary" onClick={() => setFeedback('Primary preview action activated')}>Save changes</Button>
        <Button type="button" variant="secondary" onClick={() => setFeedback('Secondary preview action activated')}>Secondary action</Button>
        <Button type="button" variant="ghost" onClick={() => setFeedback('Ghost preview action activated')}>More</Button>
      </div>
    </div>
      : view === 'feedback' ? <div className="vf-docs-studio-scene-body">
      <Text as="h3" variant="heading-md">Activity and status</Text>
      <Alert severity="success" heading="Changes saved">Your workspace is up to date.</Alert>
      <Alert severity="error" heading="Could not save">Check your connection and try again.</Alert>
      <Progress aria-label="Upload progress" value={amount} max={100} />
      <Skeleton aria-hidden style={{ blockSize: '1rem', inlineSize: '60%' }} />
      <TooltipRoot placement="bottom">
        <TooltipTrigger>
          <Button type="button" variant="secondary">More information</Button>
        </TooltipTrigger>
        <TooltipContent>A themed overlay.</TooltipContent>
      </TooltipRoot>
      <Button type="button" disabled>Unavailable action</Button>
    </div>
      : <div className="vf-docs-studio-scene-body">
      <Text as="h3" variant="heading-md">Account preferences</Text>
      <Text as="p" tone="secondary">Configure how this workspace communicates. Changes stay in this preview.</Text>
      <Rating defaultValue={3.5} precision={0.5} aria-label="Product rating" />
      <TextField label="Contact email" type="email" value={email} onChange={e => setEmail(e.target.value)}
        description="Used for notifications" fullWidth />
      <NumberField label="Quantity" defaultValue={2} min={0} max={100} stepControls="horizontal"
        incrementLabel="Increase quantity" decrementLabel="Decrease quantity" fullWidth />
      <Flow gap="sm" as="section" aria-label="Notification preferences" data-vf-docs-precision-choices="">
        <Text as="h4" variant="heading-sm">Notifications</Text>
        <label style={{ display: 'grid', gridTemplateColumns: 'auto minmax(0, 1fr)', alignItems: 'start', gap: tokens.space.sm,
          padding: tokens.space.md, border: '1px solid ' + tokens.color.border, borderRadius: tokens.radius.surface, cursor: 'pointer' }}>
          <Checkbox checked={optedIn} onChange={(e) => setOptedIn(e.target.checked)}
            aria-labelledby={radioGroup + '-updates-label'} aria-describedby={radioGroup + '-updates-help'} />
          <span style={{ display: 'grid', gap: tokens.space.xs, minInlineSize: 0, overflowWrap: 'anywhere' }}>
            <Text as="span" variant="label-md" id={radioGroup + '-updates-label'}>Send product updates</Text>
            <Text as="span" variant="body-sm" tone="secondary" id={radioGroup + '-updates-help'}>Release notes and important workspace announcements.</Text>
          </span>
        </label>
        <fieldset style={{ display: 'grid', gap: tokens.space.sm, border: 0, margin: 0, padding: 0, minInlineSize: 0 }}>
          <legend style={{ marginBlockEnd: tokens.space.xs }}>Delivery method</legend>
          {([['email', 'Email', 'Receive a detailed message in your inbox.'], ['sms', 'SMS', 'Receive a short notification on your phone.']] as const).map(([method, label, detail]) =>
            <label key={method} data-vf-docs-delivery-option={method}
              style={{ display: 'grid', gridTemplateColumns: 'auto minmax(0, 1fr)', alignItems: 'start', gap: tokens.space.sm,
                padding: tokens.space.md, borderRadius: tokens.radius.surface, cursor: 'pointer',
                background: delivery === method ? tokens.color.accentSubtle : tokens.color.surface,
                border: '1px solid ' + (delivery === method ? tokens.color.accent : tokens.color.borderRequired) }}>
              <Radio name={radioGroup} value={method} checked={delivery === method} onChange={() => setDelivery(method)}
                aria-labelledby={radioGroup + '-' + method + '-label'} aria-describedby={radioGroup + '-' + method + '-help'} />
              <span style={{ display: 'grid', gap: tokens.space.xs, minInlineSize: 0, overflowWrap: 'anywhere' }}>
                <Text as="span" variant="label-md" id={radioGroup + '-' + method + '-label'}>{label}</Text>
                <Text as="span" variant="body-sm" tone="secondary" id={radioGroup + '-' + method + '-help'}>{detail}</Text>
              </span>
            </label>)}
        </fieldset>
      </Flow>
      <label className="vf-docs-studio-field">
        <Text as="span">{'Preview amount: ' + amount + '%'}</Text>
        <Slider min={0} max={100} step={1} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
      </label>
      <div className="vf-docs-studio-inline-actions">
        <Button type="button" variant="primary" onClick={() => setFeedback('Preferences saved in preview')}>Save changes</Button>
        <Button type="button" variant="secondary"
          onClick={() => { setEmail('hello@example.com'); setOptedIn(true); setAmount(72); setDelivery('email');
                setFeedback('Preview fields reset'); }}>
          Reset fields
        </Button>
      </div>
    </div>}
    <Text as="p" role="status" aria-live="polite" data-vf-docs-preview-feedback=""
      className="vf-docs-studio-scene-status">
      {feedback}
    </Text>
  </DraftPreviewScope>;
}
