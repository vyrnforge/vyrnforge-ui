import { useState } from 'react';
import { ThemeScope } from '@vyrnforge/react';
import type { ThemeMotionOverrides } from '@vyrnforge/react';
import { Flow,AutoGrid } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Button } from '@vyrnforge/react/button';
import { Switch } from '@vyrnforge/react/switch';
import { CodeBlock } from '@vyrnforge/react/code';
import { UtilitySelect } from '../components/UtilitySelect.tsx';
import { durations,easings,themes,type ControlDuration,type Easing,type PreviewTheme } from './motion-model.ts';
function MotionSource({ motion }: {motion:ThemeMotionOverrides}) {
  const properties = Object.entries(motion).map(([role, value]) =>
    role + ': ' + JSON.stringify(value)).join(', ');
  const snippet = "import { ThemeScope, Button } from '@vyrnforge/react';\n" +
    "import '@vyrnforge/web/styles/button.css';\n\n" +
    '// The scope overrides existing tokens.motion roles for its descendants.\n' +
    '<ThemeScope' + (properties ? ' motion={{ ' + properties + ' }}' : '') + '>\n' +
    '  <Button>Continue</Button>\n</ThemeScope>\n\n' +
    '// The library respects reduced motion; component state is independent of timing.';
  return <details className="vf-docs-source-disclosure"><summary>View React token customization</summary><CodeBlock tabIndex={0}>{snippet}</CodeBlock></details>;
}
export function ControlMotionPlayground({theme,duration,easing,motion,onTheme,onDuration,onEasing}:{theme:PreviewTheme;duration:ControlDuration;easing:Easing;motion:ThemeMotionOverrides;onTheme:(value:PreviewTheme)=>void;onDuration:(value:ControlDuration)=>void;onEasing:(value:Easing)=>void}) {
  const [checked,setChecked]=useState(false);
  const [count,setCount]=useState(0);
  const [busy,setBusy]=useState(false);
  return <Flow as="section" gap="md" aria-labelledby="motion-playground-title">
    <Text as="h2" variant="heading-md" id="motion-playground-title">Interactive motion playground</Text>
    <Text as="p">Adjust inherited tokens and interact with actual VyrnForge Button, Switch and loading states. The effects preview uses the public React Motion wrapper, with shared Web CSS and no animation runtime.</Text>
    <AutoGrid minItemSize="11rem" gap="md" className="vf-docs-motion-controls">
      <UtilitySelect id="motion-duration" label="Control transition duration" value={duration} options={durations} onChange={onDuration}/>
      <UtilitySelect id="motion-easing" label="Easing" value={easing} options={easings} onChange={onEasing}/>
      <UtilitySelect id="motion-theme" label="Theme" value={theme} options={themes} onChange={onTheme}/>
    </AutoGrid>
    <ThemeScope as="section" theme={theme} className="vf-docs-customization-preview vf-docs-motion-stage" data-vf-docs-motion-stage="" motion={motion} aria-label="Motion preview">
      <Flow gap="lg">
        <Flow gap="xs"><Text as="h3" variant="heading-sm">Control transitions</Text><Text as="p" variant="body-sm">Hover and focus Button; toggle Switch. They consume the same timing and easing tokens.</Text></Flow>
        <Flow direction="inline" gap="lg" align="center" wrap="wrap">
          <Button type="button" variant="secondary" aria-label="Run action" onClick={()=>setCount(value=>value+1)}>Run</Button>
          <Flow direction="inline" align="center" gap="sm"><Switch id="motion-preview-switch" checked={checked} onChange={event=>setChecked(event.currentTarget.checked)}/><label htmlFor="motion-preview-switch">Option</label></Flow>
        </Flow>
        <Text as="p" variant="body-sm" role="status" aria-live="polite" data-vf-docs-motion-feedback="">{'Actions: '+count+'. Switch: '+(checked?'on':'off')+'.'}</Text>
        <Flow gap="xs"><Text as="h3" variant="heading-sm">Loading is separate</Text><Text as="p" variant="body-sm">A busy indicator uses loading cadence, not the control transition duration.</Text>
          <Flow direction="inline" wrap="wrap" align="center" gap="sm">
            <Button type="button" variant="secondary" onClick={()=>setBusy(value=>!value)}>{busy?'Stop busy':'Start busy'}</Button>
            <Button type="button" variant="primary" loading={busy} disabled={busy}>{busy?'Busy':'Ready'}</Button>
          </Flow>
        </Flow>
      </Flow>
    </ThemeScope>
    <Text as="p" variant="body-sm">The browser’s reduced-motion preference always takes priority in canonical component CSS. The custom 0ms option is a consumer-scoped demonstration, not a replacement for that preference.</Text>
    <MotionSource motion={motion}/>
  </Flow>;
}
