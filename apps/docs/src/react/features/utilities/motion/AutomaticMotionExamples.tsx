import { useState } from 'react';
import { ThemeScope } from '@vyrnforge/react';
import type { ThemeMotionOverrides } from '@vyrnforge/react';
import { Button } from '@vyrnforge/react/button';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Link } from '@vyrnforge/react/link';
import { CodeBlock } from '@vyrnforge/react/code';
import { DisclosureRoot,DisclosureTrigger,DisclosurePanel } from '@vyrnforge/react/disclosure';
import { TabsRoot,TabsList,TabsTab,TabsPanel } from '@vyrnforge/react/tabs';
import { ToastRoot,ToastTitle,ToastDescription,ToastClose,ToastViewport } from '@vyrnforge/react/toast';
import { UtilitySelect } from '../components/UtilitySelect.tsx';
import type { PreviewTheme } from './motion-model.ts';
type Speed='default'|'slow'|'none';
export function AutomaticMotionExamples({theme,overlayHref}:{theme:PreviewTheme;overlayHref:string}) {
  const [speed,setSpeed]=useState<Speed>('default');
  const [open,setOpen]=useState(false);
  const motion:ThemeMotionOverrides = speed === 'slow' ? { entranceDuration: '480ms' } :
    speed === 'none' ? { entranceDuration: '0ms' } : {};
  const source = "import { ThemeScope, DisclosureRoot, DisclosureTrigger, DisclosurePanel } from '@vyrnforge/react';\n" +
    "import '@vyrnforge/web/styles/disclosure.css';\n\n" +
    '<ThemeScope' + (motion.entranceDuration ? ' motion={{ entranceDuration: "' + motion.entranceDuration + '" }}' : '') + '>\n' +
    '  <DisclosureRoot>\n    <DisclosureTrigger>Details</DisclosureTrigger>\n' +
    '    <DisclosurePanel>Content is revealed automatically.</DisclosurePanel>\n' +
    '  </DisclosureRoot>\n</ThemeScope>';

  return <Flow as="section" gap="md" aria-labelledby="motion-component-examples-title" data-vf-docs-component-motion="">
    <Text as="h2" variant="heading-md" id="motion-component-examples-title">Built-in component motion</Text>
    <Text as="p">These public React components animate their own visible state by default. No manual Motion wrapper or native styling hook is required. Closing and selection still commit immediately.</Text>
    <UtilitySelect<Speed> id="motion-component-duration" label="Component entrance duration" value={speed} options={ [['default','Default · 220ms'],['slow','Slow · 480ms'],['none','No animation · 0ms']] } onChange={setSpeed}/>
    <ThemeScope theme={theme} motion={motion} className="vf-docs-customization-preview"><Flow gap="lg">
      <DisclosureRoot><DisclosureTrigger>Show details</DisclosureTrigger><DisclosurePanel><Text as="p">The disclosure panel is revealed without delaying its open state.</Text></DisclosurePanel></DisclosureRoot>
      <TabsRoot defaultValue="overview"><TabsList aria-label="Motion example tabs"><TabsTab value="overview">Overview</TabsTab><TabsTab value="details">Details</TabsTab></TabsList>
        <TabsPanel value="overview"><Text as="p">Overview content</Text></TabsPanel><TabsPanel value="details"><Text as="p">Details content</Text></TabsPanel>
      </TabsRoot>
      <Button type="button" variant="secondary" onClick={()=>setOpen(true)}>Show notification</Button>
      <ToastViewport><ToastRoot open={open} onOpenChange={setOpen} duration={0}><ToastTitle>Motion notification</ToastTitle><ToastDescription>Status is announced immediately.</ToastDescription><ToastClose aria-label="Dismiss motion notification">Close</ToastClose></ToastRoot></ToastViewport>
    </Flow></ThemeScope>
    <details className="vf-docs-source-disclosure"><summary>View React component usage</summary><CodeBlock tabIndex={0}>{source}</CodeBlock></details>
    <Text as="p">Dialog, Drawer, Popover, Tooltip and PreviewCard use the same foundation. <Link href={overlayHref}>Try the actual Overlay components.</Link></Text>
  </Flow>;
}
