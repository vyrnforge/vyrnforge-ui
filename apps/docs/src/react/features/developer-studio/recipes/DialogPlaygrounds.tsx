import { useId, useRef, useState, type ComponentProps } from 'react';
import { Button } from '@vyrnforge/react/button';
import { DialogHeader, DialogBody, DialogFooter, DialogRoot, DialogTitle, DialogDescription, DialogClose, type DialogDismissRequest } from '@vyrnforge/react/dialog';
import { AlertDialogHeader, AlertDialogBody, AlertDialogFooter, AlertDialogRoot, AlertDialogTitle, AlertDialogDescription, AlertDialogCancel, AlertDialogAction } from '@vyrnforge/react/alert-dialog';
import { DrawerHeader, DrawerBody, DrawerFooter, DrawerRoot, DrawerTitle, DrawerDescription, DrawerClose, type DrawerRootProps } from '@vyrnforge/react/drawer';
import { ToastViewport, ToastRoot, ToastTitle, ToastDescription, ToastClose } from '@vyrnforge/react/toast';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { bindStudioConfiguration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import dialogStudio from '../../../../../../../product/components/composite-widgets/transient-surfaces/dialog/docs/studio.json' with { type: 'json' };
import alertDialogStudio from '../../../../../../../product/components/composite-widgets/transient-surfaces/alert-dialog/docs/studio.json' with { type: 'json' };
import drawerStudio from '../../../../../../../product/components/composite-widgets/transient-surfaces/drawer/docs/studio.json' with { type: 'json' };
import toastStudio from '../../../../../../../product/components/composite-widgets/feedback/toast/docs/studio.json' with { type: 'json' };
import { importLine, quoted, content } from './helpers.tsx';

import type { Configuration } from '../../../../../playground-config.mjs';
import type { StudioAdapter } from '../model.ts';
type PreviewProps = ComponentProps<StudioAdapter['Preview']>;
type ModalConfig = Configuration & {
  title: string; message: string; header: boolean; footer: boolean; dividers: boolean; longContent: boolean;
  backdropDismiss: boolean; placement: NonNullable<DrawerRootProps['placement']>;
  initialFocus?: 'auto' | 'content'; preventIncidentalDismissal?: boolean;
};
type ToastConfig = Configuration & { title: string; message: string; persistent: boolean; duration: number };

const modalParts = {
  dialog: [DialogRoot, DialogHeader, DialogBody, DialogFooter, DialogTitle, DialogDescription, DialogClose],
  'alert-dialog': [AlertDialogRoot, AlertDialogHeader, AlertDialogBody, AlertDialogFooter, AlertDialogTitle, AlertDialogDescription, AlertDialogCancel, AlertDialogAction],
  drawer: [DrawerRoot, DrawerHeader, DrawerBody, DrawerFooter, DrawerTitle, DrawerDescription, DrawerClose],
} as const;
const modalNames = {
  dialog: ['DialogRoot', 'DialogHeader', 'DialogBody', 'DialogFooter', 'DialogTitle', 'DialogDescription', 'DialogClose'],
  'alert-dialog': ['AlertDialogRoot', 'AlertDialogHeader', 'AlertDialogBody', 'AlertDialogFooter', 'AlertDialogTitle', 'AlertDialogDescription', 'AlertDialogCancel', 'AlertDialogAction'],
  drawer: ['DrawerRoot', 'DrawerHeader', 'DrawerBody', 'DrawerFooter', 'DrawerTitle', 'DrawerDescription', 'DrawerClose'],
} as const;
// Authored example content is shared by the live specimen and generated usage.
type ModalSection = { title: string; details: readonly (readonly [string, string])[] };
const workspaceSections: readonly ModalSection[] = [
  { title: 'Workspace access', details: [
    ['Overview', 'Review the workspace configuration before continuing.'],
    ['Membership', 'Current members retain access to the shared workspace.'],
    ['Permissions', 'Existing roles and approval policies stay in effect.'],
    ['Invitations', 'Pending invitations can be reviewed separately.'],
  ] },
  { title: 'Communication', details: [
    ['Notifications', 'Updates follow the workspace notification preferences.'],
    ['Activity', 'Recent activity remains available to authorized members.'],
    ['Review reminders', 'Reminders are handled by the consuming application.'],
    ['Delivery', 'Notification channels can be changed in workspace settings.'],
  ] },
  { title: 'Data handling', details: [
    ['Retention', 'Existing records remain subject to the retention policy.'],
    ['Exports', 'Exports require the appropriate workspace permissions.'],
    ['History', 'Historical records remain available according to policy.'],
    ['Recovery', 'Review the application recovery options before making changes.'],
  ] },
];
function modalSections(id: keyof typeof modalParts, longContent: boolean): readonly ModalSection[] {
  if (longContent) return workspaceSections;
  if (id === 'alert-dialog') return [{ title: 'Before confirming', details: [
    ['Decision', 'Confirm to acknowledge this example, or cancel without confirming.'],
  ] }];
  if (id === 'drawer') return [{ title: 'Workspace details', details: [
    ['Access', 'Members retain their existing roles and permissions.'],
    ['Notifications', 'Updates follow the workspace notification preferences.'],
    ['Retention', 'Existing records remain subject to the retention policy.'],
  ] }];
  return [{ title: 'Workspace details', details: [
    ['Access', 'Review the current settings before continuing.'],
  ] }];
}
function ModalExampleBody({ sections }: { sections: readonly ModalSection[] }) {
  return <Flow gap="sm">{sections.map(section => (
    <Flow key={section.title} gap="sm">
      <Text as="strong" variant="title-sm"><bdi>{section.title}</bdi></Text>
      {section.details.map(([heading, detail]) => <Flow key={heading} gap="xs">
        <Text as="strong" variant="label-lg"><bdi>{heading}</bdi></Text>
        <Text as="p"><bdi>{detail}</bdi></Text>
      </Flow>)}
    </Flow>
  ))}</Flow>;
}
function modalBodySource(sections: readonly ModalSection[], depth: number): string[] {
  return [
    '<Flow gap="sm">',
    ...sections.flatMap(section => [
      '  <Flow gap="sm">',
      '    <Text as="strong" variant="title-sm"><bdi>' + content(section.title) + '</bdi></Text>',
      ...section.details.flatMap(([heading, detail]) => [
        '    <Flow gap="xs">',
        '      <Text as="strong" variant="label-lg"><bdi>' + content(heading) + '</bdi></Text>',
        '      <Text as="p"><bdi>' + content(detail) + '</bdi></Text>',
        '    </Flow>',
      ]),
      '  </Flow>',
    ]),
    '</Flow>',
  ].map(line => ' '.repeat(depth) + line);
}
function modalAdapter(id: keyof typeof modalParts, definition: Parameters<typeof resolveStudioConfiguration>[0]): StudioAdapter {
  const required = id === 'alert-dialog';
  const edge = id === 'drawer';
  const [, Header, Body, Footer, Title, Description, Close, Action] = modalParts[id];
  const [rootName, headerName, bodyName, footerName, titleName, descriptionName, closeName, actionName] = modalNames[id];
  function Preview({ config: configuration, report }: PreviewProps) {
    const config = configuration as ModalConfig;
    const [open, setOpen] = useState(false);
    const descriptionId = useId();
    const contentRef = useRef<HTMLDivElement>(null);
    const focusContent = !required && config.initialFocus === 'content';
    const props = { open, onOpenChange: (next: boolean) => { setOpen(next); report?.('onOpenChange', { open: next }); },
      descriptionId, ...(focusContent ? { initialFocusRef: contentRef } : {}),
      onDismissRequest: (request: DialogDismissRequest) => {
        if (!required && config.preventIncidentalDismissal && request.reason !== 'close-control') request.preventDefault();
        report?.('onDismissRequest', { reason: request.reason, defaultPrevented: request.defaultPrevented });
      } };
    const title = <Title><bdi>{config.title || 'Details'}</bdi></Title>;
    const description = <Description id={descriptionId}><bdi>{config.message || 'Review this information.'}</bdi></Description>;
    const close = <Close autoFocus={required || undefined} data-vf-button="" data-vf-variant="secondary">{required ? 'Cancel' : 'Close'}</Close>;
    const action = required && Action ? <Action data-vf-button="">Confirm example</Action> : null;
    const bodyContent = <ModalExampleBody sections={modalSections(id, config.longContent)} />;
    const children = <>
      {config.header ? <Header divider={config.dividers}>{title}{description}</Header> : title}
      {config.header ? null : description}
      <Body {...(config.longContent ? { tabIndex: 0, role: 'region', 'aria-label': 'Details' } : {})}>
        {focusContent ? <Flow ref={contentRef} tabIndex={-1} role="group" aria-label="Task content">{bodyContent}</Flow> : bodyContent}
      </Body>
      {config.footer ? <Footer divider={config.dividers}>{close}{action}</Footer> : close}
      {config.footer ? null : action}
    </>;
    return <Flow gap="sm">
      <Button type="button" onClick={() => setOpen(true)}>{'Open ' + id.replace('-', ' ')}</Button>
      {required ? <AlertDialogRoot {...props}>{children}</AlertDialogRoot>
        : edge ? <DrawerRoot {...props} backdropDismiss={config.backdropDismiss} placement={config.placement}>{children}</DrawerRoot>
        : <DialogRoot {...props} backdropDismiss={config.backdropDismiss}>{children}</DialogRoot>}
    </Flow>;
  }
  return {
    studio: true,
    compactPresets: true,
    ...bindStudioConfiguration(resolveStudioConfiguration(definition), {
      dividers: { available: (config: Configuration) => Boolean(config.header || config.footer), hideWhenUnavailable: true },
    }),
    Preview,
    source(configuration: Configuration) {
      const config = configuration as ModalConfig;
      const focusContent = !required && config.initialFocus === 'content';
      return [focusContent ? "import { useId, useRef, useState } from 'react';" : "import { useId, useState } from 'react';", importLine(modalNames[id].filter(name => (config.header || name !== headerName) && (config.footer || name !== footerName)).join(', '), id),
        importLine('Button', 'button'), importLine('Flow', 'layout'), importLine('Text', 'text'), '',
        'export default function Example() {', '  const [open, setOpen] = useState(false);', '  const descriptionId = useId();',
        ...(focusContent ? ['  const contentRef = useRef<HTMLDivElement>(null);'] : []),
        '  return (', '    <Flow gap="sm">', '      <Button type="button" onClick={() => setOpen(true)}>Open ' + id.replace('-', ' ') + '</Button>',
        '      <' + rootName + ' open={open} onOpenChange={setOpen} descriptionId={descriptionId}' +
          (!required && config.backdropDismiss ? ' backdropDismiss' : '') + (focusContent ? ' initialFocusRef={contentRef}' : '') +
          (!required && config.preventIncidentalDismissal ? " onDismissRequest={request => { if (request.reason !== 'close-control') request.preventDefault(); }}" : '') +
          (edge && config.placement !== 'end' ? ' placement=' + quoted(config.placement) : '') + '>',
        ...(config.header ? ['        <' + headerName + (config.dividers ? ' divider' : '') + '>'] : []),
        (config.header ? '          <' : '        <') + titleName + '><bdi>' + content(config.title || 'Details') + '</bdi></' + titleName + '>',
        (config.header ? '          <' : '        <') + descriptionName + ' id={descriptionId}><bdi>' + content(config.message || 'Review this information.') + '</bdi></' + descriptionName + '>',
        ...(config.header ? ['        </' + headerName + '>'] : []),
        '        <' + bodyName + (config.longContent ? ' tabIndex={0} role="region" aria-label="Details"' : '') + '>',
        ...(focusContent ? ['          <Flow ref={contentRef} tabIndex={-1} role="group" aria-label="Task content">'] : []),
        ...modalBodySource(modalSections(id, config.longContent), focusContent ? 12 : 10),
        ...(focusContent ? ['          </Flow>'] : []),
        '        </' + bodyName + '>',
        ...(config.footer ? ['        <' + footerName + (config.dividers ? ' divider' : '') + '>'] : []),
        (config.footer ? '          <' : '        <') + closeName + (required ? ' autoFocus' : '') + ' data-vf-button="" data-vf-variant="secondary">' + (required ? 'Cancel' : 'Close') + '</' + closeName + '>',
        ...(required ? [(config.footer ? '          <' : '        <') + actionName + ' data-vf-button="">Confirm example</' + actionName + '>'] : []),
        ...(config.footer ? ['        </' + footerName + '>'] : []), '      </' + rootName + '>', '    </Flow>', '  );', '}'].join('\n');
    },
  };
}
export const dialogPlayground = { recipeUnit: 'component:dialog', ...modalAdapter('dialog', dialogStudio.configuration) } satisfies StudioAdapter & { recipeUnit: string };
export const alertDialogPlayground = { recipeUnit: 'component:alert-dialog', ...modalAdapter('alert-dialog', alertDialogStudio.configuration) } satisfies StudioAdapter & { recipeUnit: string };
export const drawerPlayground = { recipeUnit: 'component:drawer', ...modalAdapter('drawer', drawerStudio.configuration) } satisfies StudioAdapter & { recipeUnit: string };
function ToastPreview({ config: configuration, report }: PreviewProps) {
  const config = configuration as ToastConfig;
  const [open, setOpen] = useState(false);
  return <Flow gap="sm">
    <Button type="button" onClick={() => setOpen(true)}>Show notification</Button>
    <ToastViewport style={{ position: 'static', inlineSize: '100%' }}>
      <ToastRoot open={open} onOpenChange={next => { setOpen(next); report?.('onOpenChange', { open: next }); }} duration={config.persistent ? 0 : config.duration}>
        <ToastTitle>{config.title || 'Saved'}</ToastTitle>
        <ToastDescription>{config.message || 'Preferences are up to date.'}</ToastDescription>
        <ToastClose aria-label="Dismiss notification">×</ToastClose>
      </ToastRoot>
    </ToastViewport>
  </Flow>;
}
export const toastPlayground = {
  recipeUnit: 'component:toast',
  studio: true,
  compactPresets: true,
  reportsValueChanges: true,
  ...bindStudioConfiguration(resolveStudioConfiguration(toastStudio.configuration), {
    "duration": { available:(c: Configuration)=>!c.persistent, hideWhenUnavailable:true },
  }),
  Preview:ToastPreview,
  source(configuration: Configuration) {
    const config = configuration as ToastConfig;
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
} satisfies StudioAdapter & { recipeUnit: string };
