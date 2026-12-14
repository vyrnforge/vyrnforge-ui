import { useState } from 'react';
import { Button } from '@vyrnforge/react/button';
import { Text } from '@vyrnforge/react/text';
import { Flow } from '@vyrnforge/react/layout';
import { ThemeScope, tokens } from '@vyrnforge/react';
import { PopoverRoot, PopoverTrigger, PopoverContent } from '@vyrnforge/react/popover';
import { TooltipRoot, TooltipTrigger, TooltipContent } from '@vyrnforge/react/tooltip';
import { PreviewCardRoot, PreviewCardTrigger, PreviewCardContent } from '@vyrnforge/react/preview-card';
import { DialogRoot, DialogTitle, DialogBody, DialogClose } from '@vyrnforge/react/dialog';
import { DrawerRoot, DrawerTitle, DrawerBody, DrawerClose } from '@vyrnforge/react/drawer';
import type { OverlaySettings } from './overlay-model.ts';

export function OverlayPreview({ kind, placement, theme, direction, elevation }: OverlaySettings) {
  const [dialogOpen,setDialogOpen]=useState(false);
  const [drawerOpen,setDrawerOpen]=useState(false);
  const [feedback,setFeedback]=useState('');
  const anchored = ['popover','tooltip','preview-card'].includes(kind);
  const supportsElevation = kind==='popover'||kind==='preview-card';
  const shadow=elevation==='subtle'?tokens.shadow.sm:elevation==='strong'?tokens.shadow.lg:undefined;
  let example;
  if(kind==='popover') {
    example=<PopoverRoot placement={placement}>
      <PopoverTrigger aria-label="Open Popover" data-vf-button="" data-vf-variant="secondary">Open</PopoverTrigger>
      <PopoverContent aria-label="Overlay utility details"><Flow gap="sm">
        <Text as="strong">Details</Text><Text as="p">Escape or click outside to dismiss.</Text>
        <Button type="button" size="sm" variant="secondary" onClick={()=>setFeedback('Popover action activated')}>Test action</Button>
      </Flow></PopoverContent>
    </PopoverRoot>;
  } else if(kind==='tooltip') {
    example=<TooltipRoot placement={placement} openDelay={0}>
      <TooltipTrigger><Button type="button" variant="secondary" aria-label="Explain this control">Focus or hover</Button></TooltipTrigger>
      <TooltipContent>Short description; no interactive controls.</TooltipContent>
    </TooltipRoot>;
  } else if(kind==='preview-card') {
    example=<PreviewCardRoot placement={placement} openDelay={0}>
      <PreviewCardTrigger><Button type="button" variant="secondary">Preview profile</Button></PreviewCardTrigger>
      <PreviewCardContent role="region" aria-label="Profile preview"><Flow gap="xs"><Text as="strong">Example profile</Text><Text as="p">A contextual preview on focus or hover.</Text></Flow></PreviewCardContent>
    </PreviewCardRoot>;
  } else if(kind==='dialog') {
    example=<Flow gap="sm" align="center"><Button type="button" variant="secondary" onClick={()=>setDialogOpen(true)}>Open Dialog</Button>
      <DialogRoot open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogTitle>Modal dialog</DialogTitle><DialogBody><Text as="p">This uses native dialog top-layer and focus behavior.</Text></DialogBody>
        <DialogClose data-vf-button="" data-vf-variant="secondary">Close Dialog</DialogClose>
      </DialogRoot></Flow>;
  } else {
    example=<Flow gap="sm" align="center"><Button type="button" variant="secondary" onClick={()=>setDrawerOpen(true)}>Open Drawer</Button>
      <DrawerRoot open={drawerOpen} onOpenChange={setDrawerOpen} placement="end">
        <DrawerTitle>Modal drawer</DrawerTitle><DrawerBody><Text as="p">A modal surface at the logical end edge.</Text></DrawerBody>
        <DrawerClose data-vf-button="" data-vf-variant="secondary">Close Drawer</DrawerClose>
      </DrawerRoot></Flow>;
  }
  return <ThemeScope as="div" theme={theme} dir={direction} className="vf-docs-overlay-stage" data-vf-docs-overlay-stage="" data-vf-docs-overlay-kind={kind}
    {...(supportsElevation&&shadow?{tokens:{shadow:{popover:shadow}}}:{})}>
    <Flow gap="md" align="center">
      <Text as="p" variant="body-sm">{anchored?'Use keyboard focus, hover, or click as appropriate; press Escape to dismiss.':'Open a native modal surface; press Escape or use its close button.'}</Text>
      {example}
      <Text as="p" variant="body-sm" tone="secondary" role="status" aria-live="polite" data-vf-docs-overlay-status="">{feedback}</Text>
    </Flow>
  </ThemeScope>;
}
