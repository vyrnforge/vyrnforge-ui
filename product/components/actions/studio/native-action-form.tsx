import type { ReactNode } from 'react';
import { Input } from '@vyrnforge/react/input';
import { Flow } from '@vyrnforge/react/layout';
import { importLine, markup, snippet, type PreviewProps } from '../../../../tooling/studio/authoring.tsx';
import type { ActionType } from '../shared/contracts/interaction.ts';

function needsForm(type: ActionType) {
  return type === 'submit' || type === 'reset';
}

export function nativeActionForm(type: ActionType, action: ReactNode, report?: PreviewProps['report']) {
  if (!needsForm(type)) return action;
  return (
    <Flow
      as="form"
      gap="sm"
      align="center"
      style={{ inlineSize: '100%' }}
      onSubmit={(event) => {
        event.preventDefault();
        report?.('onSubmit', {});
      }}
      onReset={() => report?.('onReset', {})}
    >
      <label>
        Form value <Input name="example" defaultValue="Example" />
      </label>
      {action}
    </Flow>
  );
}

export function nativeActionSource(type: ActionType, imports: string[], action: string, setup: readonly string[] = []) {
  if (!needsForm(type)) return snippet(imports, action, { setup });
  return snippet(
    [...imports, importLine('Input', 'input'), importLine('Flow', 'layout')],
    markup(
      'Flow',
      ['as="form"', 'gap="sm"', 'align="center"', 'onSubmit={event => event.preventDefault()}'],
      '<label>Form value <Input name="example" defaultValue="Example" /></label>\n' + action,
    ),
    { setup: [...setup, '// Native form behavior; handle submission in your application.'] },
  );
}
