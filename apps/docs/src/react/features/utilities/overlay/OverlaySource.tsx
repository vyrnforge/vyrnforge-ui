import { CodeBlock } from '@vyrnforge/react/code';
import type { OverlaySettings } from './overlay-model.ts';
export function OverlaySource({ kind, placement, theme, elevation, direction }: OverlaySettings) {
  const modal = kind === 'dialog' || kind === 'drawer';
  const elevationStyle = elevation === 'default' || modal || kind === 'tooltip' ? '' :
    " tokens={{ shadow: { popover: tokens.shadow." +
      (elevation === 'subtle' ? 'sm' : 'lg') + " } }}";
  const names = {
    popover: 'PopoverRoot, PopoverTrigger, PopoverContent',
    tooltip: 'TooltipRoot, TooltipTrigger, TooltipContent',
    'preview-card': 'PreviewCardRoot, PreviewCardTrigger, PreviewCardContent',
    dialog: 'DialogRoot, DialogTitle, DialogBody, DialogClose',
    drawer: 'DrawerRoot, DrawerTitle, DrawerBody, DrawerClose',
  };
  const example = {
    popover: '<PopoverRoot placement="' + placement + '">\n' +
      '  <PopoverTrigger aria-label="Open Popover" data-vf-button="" data-vf-variant="secondary">Open</PopoverTrigger>\n' +
      '  <PopoverContent aria-label="Details">Contextual content</PopoverContent>\n' +
      '</PopoverRoot>',
    tooltip: '<TooltipRoot placement="' + placement + '">\n' +
      '  <TooltipTrigger><Button type="button">Help</Button></TooltipTrigger>\n' +
      '  <TooltipContent>Short description</TooltipContent>\n' +
      '</TooltipRoot>',
    'preview-card': '<PreviewCardRoot placement="' + placement + '">\n' +
      '  <PreviewCardTrigger><Button type="button">Profile</Button></PreviewCardTrigger>\n' +
      '  <PreviewCardContent role="region" aria-label="Profile preview">Preview</PreviewCardContent>\n' +
      '</PreviewCardRoot>',
    dialog: '<Button type="button" onClick={() => setOpen(true)}>Open Dialog</Button>\n' +
      '<DialogRoot open={open} onOpenChange={setOpen}>\n' +
      '  <DialogTitle>Details</DialogTitle>\n' +
      '  <DialogBody>Modal content</DialogBody>\n' +
      '  <DialogClose>Close</DialogClose>\n' +
      '</DialogRoot>',
    drawer: '<Button type="button" onClick={() => setOpen(true)}>Open Drawer</Button>\n' +
      '<DrawerRoot open={open} onOpenChange={setOpen} placement="end">\n' +
      '  <DrawerTitle>Settings</DrawerTitle>\n' +
      '  <DrawerBody>Modal side panel</DrawerBody>\n' +
      '  <DrawerClose>Close</DrawerClose>\n' +
      '</DrawerRoot>',
  };
  const source = (modal ? "import { useState } from 'react';\n" : '') +
    "import { ThemeScope" + (elevationStyle ? ', tokens' : '') + " } from '@vyrnforge/react';\n" +
    (kind === 'popover' ? '' : "import { Button } from '@vyrnforge/react/button';\n") +
    'import { ' + names[kind] + " } from '@vyrnforge/react/" + kind + "';\n" +
    "import '@vyrnforge/web/styles/" + kind + ".css';\n" +
    "import '@vyrnforge/web/styles/button.css';\n\n" +
    'export default function Example() {\n' +
    (modal ? '  const [open, setOpen] = useState(false);\n' : '') +
    '  return (\n' +
    '    <ThemeScope theme="' + theme + '" dir="' + direction + '"' + elevationStyle + '>\n' +
    '      ' + example[kind].split('\n').join('\n      ') + '\n' +
    '    </ThemeScope>\n' +
    '  );\n}';
  return <details className="vf-docs-source-disclosure"><summary>View public React usage</summary><CodeBlock tabIndex={0}>{source}</CodeBlock></details>;
}
