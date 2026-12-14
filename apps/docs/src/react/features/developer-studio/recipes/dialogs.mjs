import { createElement as h, useId, useState } from 'react';
import { Button } from '@vyrnforge/react/button';
import { DialogHeader, DialogBody, DialogFooter, DialogRoot, DialogTitle, DialogDescription, DialogClose } from '@vyrnforge/react/dialog';
import { AlertDialogHeader, AlertDialogBody, AlertDialogFooter, AlertDialogRoot, AlertDialogTitle, AlertDialogDescription, AlertDialogCancel, AlertDialogAction } from '@vyrnforge/react/alert-dialog';
import { DrawerHeader, DrawerBody, DrawerFooter, DrawerRoot, DrawerTitle, DrawerDescription, DrawerClose } from '@vyrnforge/react/drawer';
import { ToastViewport, ToastRoot, ToastTitle, ToastDescription, ToastClose } from '@vyrnforge/react/toast';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import dialogStudio from '../../../../../../../product/components/composite-widgets/transient-surfaces/dialog/docs/studio.json' with { type: 'json' };
import alertDialogStudio from '../../../../../../../product/components/composite-widgets/transient-surfaces/alert-dialog/docs/studio.json' with { type: 'json' };
import drawerStudio from '../../../../../../../product/components/composite-widgets/transient-surfaces/drawer/docs/studio.json' with { type: 'json' };
import toastStudio from '../../../../../../../product/components/composite-widgets/feedback/toast/docs/studio.json' with { type: 'json' };
import { importLine, label, quoted, content } from './helpers.mjs';

const modalParts = {
  dialog: [DialogRoot, DialogHeader, DialogBody, DialogFooter, DialogTitle, DialogDescription, DialogClose],
  'alert-dialog': [AlertDialogRoot, AlertDialogHeader, AlertDialogBody, AlertDialogFooter, AlertDialogTitle, AlertDialogDescription, AlertDialogCancel, AlertDialogAction],
  drawer: [DrawerRoot, DrawerHeader, DrawerBody, DrawerFooter, DrawerTitle, DrawerDescription, DrawerClose],
};
const modalNames = {
  dialog: ['DialogRoot', 'DialogHeader', 'DialogBody', 'DialogFooter', 'DialogTitle', 'DialogDescription', 'DialogClose'],
  'alert-dialog': ['AlertDialogRoot', 'AlertDialogHeader', 'AlertDialogBody', 'AlertDialogFooter', 'AlertDialogTitle', 'AlertDialogDescription', 'AlertDialogCancel', 'AlertDialogAction'],
  drawer: ['DrawerRoot', 'DrawerHeader', 'DrawerBody', 'DrawerFooter', 'DrawerTitle', 'DrawerDescription', 'DrawerClose'],
};
function modalAdapter(id, definition) {
  const required = id === 'alert-dialog';
  const edge = id === 'drawer';
  const [Root, Header, Body, Footer, Title, Description, Close, Action] = modalParts[id];
  const [rootName, headerName, bodyName, footerName, titleName, descriptionName, closeName, actionName] = modalNames[id];
  function Preview({ config, report }) {
    const [open, setOpen] = useState(false);
    const descriptionId = useId();
    const props = { open, onOpenChange: next => { setOpen(next); report?.('onOpenChange', { open: next }); }, descriptionId,
      onDismissRequest: request => report?.('onDismissRequest', { reason: request.reason }),
      ...(!required ? { backdropDismiss: config.backdropDismiss } : {}),
      ...(edge ? { placement: config.placement } : {}) };
    const title = h(Title, null, config.title || 'Details');
    const description = h(Description, { id: descriptionId }, config.message || 'Review this information.');
    const close = h(Close, { autoFocus: required || undefined, 'data-vf-button': '', 'data-vf-variant': 'secondary' }, required ? 'Cancel' : 'Close');
    const action = required ? h(Action, { 'data-vf-button': '' }, 'Confirm example') : null;
    return h(Flow, { gap: 'sm' },
      h(Button, { type: 'button', onClick: () => setOpen(true) }, 'Open ' + id.replace('-', ' ')),
      h(Root, props,
        config.header ? h(Header, { divider: config.dividers }, title, description) : title,
        config.header ? null : description,
        h(Body, config.longContent ? { tabIndex: 0, role: 'region', 'aria-label': 'Details' } : null, config.longContent ? Array.from({ length: 24 }, (_, index) =>
          h(Text, { as: 'p', key: index }, 'Additional details ' + (index + 1))) : 'Task content'),
        config.footer ? h(Footer, { divider: config.dividers }, close, action) : close,
        config.footer ? null : action));
  }
  return {
    studio: true,
    compactPresets: true,
    ...bindStudioConfiguration(resolveStudioConfiguration(definition), {
      dividers: { available: config => config.header || config.footer, hideWhenUnavailable: true },
    }),
    Preview,
    source(config) {
      return ["import { useId, useState } from 'react';", importLine(modalNames[id].filter(name => (config.header || name !== headerName) && (config.footer || name !== footerName)).join(', '), id),
        importLine('Button', 'button'), importLine('Flow', 'layout'), '',
        'export default function Example() {', '  const [open, setOpen] = useState(false);', '  const descriptionId = useId();',
        '  return (', '    <Flow gap="sm">', '      <Button type="button" onClick={() => setOpen(true)}>Open ' + id.replace('-', ' ') + '</Button>',
        '      <' + rootName + ' open={open} onOpenChange={setOpen} descriptionId={descriptionId}' +
          (!required && config.backdropDismiss ? ' backdropDismiss' : '') + (edge && config.placement !== 'end' ? ' placement=' + quoted(config.placement) : '') + '>',
        ...(config.header ? ['        <' + headerName + (config.dividers ? ' divider' : '') + '>'] : []),
        (config.header ? '          <' : '        <') + titleName + '>' + content(config.title || 'Details') + '</' + titleName + '>',
        (config.header ? '          <' : '        <') + descriptionName + ' id={descriptionId}>' + content(config.message || 'Review this information.') + '</' + descriptionName + '>',
        ...(config.header ? ['        </' + headerName + '>'] : []),
        '        <' + bodyName + (config.longContent ? ' tabIndex={0} role="region" aria-label="Details"' : '') + '>',
        config.longContent ? '          {Array.from({ length: 24 }, (_, index) => <p key={index}>Additional details {index + 1}</p>)}' : '          Task content',
        '        </' + bodyName + '>',
        ...(config.footer ? ['        <' + footerName + (config.dividers ? ' divider' : '') + '>'] : []),
        (config.footer ? '          <' : '        <') + closeName + (required ? ' autoFocus' : '') + ' data-vf-button="" data-vf-variant="secondary">' + (required ? 'Cancel' : 'Close') + '</' + closeName + '>',
        ...(required ? [(config.footer ? '          <' : '        <') + actionName + ' data-vf-button="">Confirm example</' + actionName + '>'] : []),
        ...(config.footer ? ['        </' + footerName + '>'] : []), '      </' + rootName + '>', '    </Flow>', '  );', '}'].join('\n');
    },
  };
}
export const dialogPlayground = { recipeUnit: 'component:dialog', ...modalAdapter('dialog', dialogStudio.configuration) };
export const alertDialogPlayground = { recipeUnit: 'component:alert-dialog', ...modalAdapter('alert-dialog', alertDialogStudio.configuration) };
export const drawerPlayground = { recipeUnit: 'component:drawer', ...modalAdapter('drawer', drawerStudio.configuration) };
function ToastPreview({config,report}) {
  const [open,setOpen] = useState(false);
  return h(Flow,{gap:'sm'},
    h(Button,{type:'button',onClick:()=>setOpen(true)},'Show notification'),
    h(ToastViewport,{style:{position:'static',inlineSize:'100%'}},
      h(ToastRoot,{open,onOpenChange:next => { setOpen(next); report?.('onOpenChange', { open:next }); },duration:config.persistent ? 0 : config.duration},
        h(ToastTitle,null,config.title || 'Saved'),
        h(ToastDescription,null,config.message || 'Preferences are up to date.'),
        h(ToastClose,{'aria-label':'Dismiss notification'},'×'))));
}
export const toastPlayground = {
  recipeUnit: 'component:toast',
  studio: true,
  compactPresets: true,
  reportsValueChanges: true,
  ...bindStudioConfiguration(resolveStudioConfiguration(toastStudio.configuration), {
    "duration": { available:c=>!c.persistent, hideWhenUnavailable:true },
  }),
  Preview:ToastPreview,
  source(config) {
    return ["import { useState } from 'react';",importLine('ToastViewport, ToastRoot, ToastTitle, ToastDescription, ToastClose','toast'),
      importLine('Button','button'),importLine('Flow','layout'),'','export default function Example() {',
      '  const [open,setOpen] = useState(false);','  return <Flow gap="sm">',
      '    <Button type="button" onClick={() => setOpen(true)}>Show notification</Button>',
      '    <ToastViewport style={{ position: "static", inlineSize: "100%" }}>',
      '      <ToastRoot open={open} onOpenChange={setOpen} duration={' + (config.persistent ? 0 : config.duration) + '}>',
      '        <ToastTitle>' + content(config.title || 'Saved') + '</ToastTitle>',
      '        <ToastDescription>' + content(config.message || 'Preferences are up to date.') + '</ToastDescription>',
      '        <ToastClose aria-label="Dismiss notification">×</ToastClose>','      </ToastRoot>','    </ToastViewport>','  </Flow>;','}'].join('\n');
  },
};
