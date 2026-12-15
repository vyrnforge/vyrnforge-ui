import { useState } from 'react';
import { Motion, ThemeScope } from '@vyrnforge/react';
import type { MotionEffect, MotionDirection, ThemeMotionOverrides } from '@vyrnforge/react';
import { Button } from '@vyrnforge/react/button';
import { Switch } from '@vyrnforge/react/switch';
import { Flow, AutoGrid } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { CodeBlock } from '@vyrnforge/react/code';
import { UtilitySelect } from '../components/UtilitySelect.tsx';
import { effects, entranceDurations, targets, origins, directions, type PreviewTheme, type EntranceDuration, type Direction, type Target } from './motion-model.ts';

export function MotionEffectsPlayground({theme,motion}:{theme:PreviewTheme;motion:ThemeMotionOverrides}) {
  const [effect,setEffect]=useState<MotionEffect>('fade');
  const [active,setActive]=useState(true);
  const [entranceDuration,setEntranceDuration]=useState<EntranceDuration>('default');
  const [origin,setOrigin]=useState<MotionDirection>('block-end');
  const [direction,setDirection]=useState<Direction>('ltr');
  const [target,setTarget]=useState<Target>('group');
  const [replay,setReplay]=useState(0);
  const [checked,setChecked]=useState(false);
  const [actionCount,setActionCount]=useState(0);
  const sampleButton=()=> <Button type="button" size="sm" variant="secondary" onClick={()=>setActionCount(value=>value+1)} aria-label="Sample action">Action</Button>;
  const sampleSwitch=()=> <Flow direction="inline" gap="sm" align="center"><Switch id="motion-effect-switch" checked={checked} onChange={event=>setChecked(event.currentTarget.checked)}/><label htmlFor="motion-effect-switch">Option</label></Flow>;
  const selectedDuration = entranceDuration === 'slow' ? 480 : entranceDuration === 'fast' ? 200 : undefined;
  const components = target === 'button' ? 'Motion, Button' : target === 'switch'
    ? 'Motion, Switch, Flow' : 'Motion, Button, Switch, Flow';
  const switchSource = '  <Flow direction="inline" gap="sm" align="center">\n' +
    '    <Switch id="example-switch" />\n' +
    '    <label htmlFor="example-switch">Option</label>\n' +
    '  </Flow>';
  const children = target === 'button' ? '  <Button>Continue</Button>' : target === 'switch'
    ? switchSource : '  <Flow direction="inline" wrap="wrap" gap="md" align="center">\n' +
      '    <Button>Continue</Button>\n' + switchSource.split('\n').map((line) => '  ' + line).join('\n') +
      '\n  </Flow>';
  const code = 'import { ' + components + " } from '@vyrnforge/react';\n" +
    "import '@vyrnforge/web/styles/foundation.css';\n" +
    (target !== 'switch' ? "import '@vyrnforge/web/styles/button.css';\n" : '') +
    (target !== 'button' ? "import '@vyrnforge/web/styles/switch.css';\nimport '@vyrnforge/web/styles/layout.css';\n" : '') +
    '\n<Motion effect="' + effect + '"' +
    (['slide', 'fade-slide'].includes(effect) ? ' direction="' + origin + '"' : '') +
    (selectedDuration === undefined ? '' : ' duration={' + selectedDuration + '}') +
    (active ? '' : ' active={false}') +
    '>\n' + children + '\n</Motion>\n' +
    '// The application owns presence and exit; Motion decorates entrance.';

  const restart=<T,>(set:(value:T)=>void)=>(next:T)=>{set(next);setReplay(value=>value+1);};
  return <Flow as="section" gap="md" aria-labelledby="motion-effects-title" data-vf-docs-motion-effects="">
    <Text as="h2" variant="heading-md" id="motion-effects-title">Reusable entrance effects</Text>
    <Text as="p">The public React Motion component wraps real components with shared Web CSS effects. Entrance timing defaults to 220ms; Button and Switch feedback remains at 120ms.</Text>
    <AutoGrid minItemSize="9rem" gap="md">
      <UtilitySelect id="motion-effect" label="Effect" value={effect} options={effects} onChange={restart(setEffect)}/>
      <UtilitySelect id="motion-entrance-duration" label="Entrance duration" value={entranceDuration} options={entranceDurations} onChange={restart(setEntranceDuration)}/>
      <UtilitySelect id="motion-target" label="Target" value={target} options={targets} onChange={restart(setTarget)}/>
      <UtilitySelect id="motion-origin" label="Slide origin" value={origin} options={origins} onChange={restart(setOrigin)}/>
      <UtilitySelect id="motion-direction" label="Writing direction" value={direction} options={directions} onChange={restart(setDirection)}/>
    </AutoGrid>
    <Flow direction="inline" gap="md" wrap="wrap" align="center">
      <Button type="button" variant="secondary" disabled={!active} onClick={()=>setReplay(value=>value+1)}>Replay effect</Button>
      <Flow direction="inline" gap="sm" align="center"><Switch id="motion-effect-active" checked={active} onChange={event=>setActive(event.currentTarget.checked)}/><label htmlFor="motion-effect-active">Enable effect</label></Flow>
    </Flow>
    <ThemeScope as="div" theme={theme} dir={direction} motion={motion} className="vf-docs-customization-preview" data-vf-docs-motion-demo-stage="">
      <Flow align="center" justify="center" style={{minBlockSize:'9rem'}}>
        <Motion key={[effect,origin,direction,target,entranceDuration,replay].join(':')} effect={effect} active={active} direction={origin} {...(selectedDuration===undefined?{}:{duration:selectedDuration})} data-vf-docs-motion-preview="" data-vf-motion-sample={target}>
          <Flow gap="sm" align="center">
            {target==='button'?sampleButton():target==='switch'?sampleSwitch():<Flow direction="inline" wrap="wrap" gap="md" align="center">{sampleButton()}{sampleSwitch()}</Flow>}
            <Text as="p" variant="body-sm">{effect+' · '+target}</Text>
          </Flow>
        </Motion>
      </Flow>
    </ThemeScope>
    <Text as="p" variant="body-sm" role="status" aria-live="polite" data-vf-docs-motion-sample-status="">{'Sample actions: '+actionCount+'. Switch: '+(checked?'on':'off')+'.'}</Text>
    <details className="vf-docs-source-disclosure"><summary>View React Motion source</summary><CodeBlock tabIndex={0}>{code}</CodeBlock></details>
    <Text as="p" variant="body-sm">Entrance only. React Motion renders a native wrapper and accepts effect, active, direction and duration props. Set active to false to remove decoration without hiding or remounting its children. For exit, presence, dismissal and focus, follow the individual component contract; reduced motion suppresses these effects automatically.</Text>
  </Flow>;
}
