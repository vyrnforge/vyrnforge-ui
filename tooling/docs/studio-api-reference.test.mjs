import { describe, expect, it } from 'vitest';
import { projectStudioApi } from './studio-api-reference.mjs';

describe('Studio API index', () => {
  it('projects declared exported members and aliases without inventing native props or defaults', () => {
    const source = "export type Tone = 'accent' | 'neutral';\nexport interface ActionProps extends NativeProps {\n/** Visible name. */\nlabel: string;\ntone?: Tone;\nonChange?: (value: boolean) => void;\nonSelect?(value: string): void;\n}\ninterface PrivateProps { secret: string }\nexport type ChildProps = ActionProps;";
    const rows = projectStudioApi(source);
    expect(rows).toEqual([
      { owner:'Tone', name:'type', type:"'accent' | 'neutral'", requirement:'Type alias' },
      { owner:'ActionProps', name:'extends', type:'NativeProps', requirement:'Inherited contract' },
      { owner:'ActionProps', name:'label', type:'string', requirement:'Required', description:'Visible name.' },
      { owner:'ActionProps', name:'tone', type:'Tone', requirement:'Optional' },
      { owner:'ActionProps', name:'onChange', type:'(value: boolean) => void', requirement:'Optional' },
      { owner:'ActionProps', name:'onSelect', type:'onSelect?(value: string): void', requirement:'Optional' },
      { owner:'ChildProps', name:'type', type:'ActionProps', requirement:'Type alias' },
    ]);
    expect(projectStudioApi(undefined)).toEqual([]);
  });
});

it('indexes inventory-only alias branches and public class members without widening Studio output', () => {
  const source = "export type Props = Base & { size?: string } & ({ mode: 'single'; value: string } | { mode: 'multi'; value: string[] });\nexport class Adapter extends Base { readonly size: Signal<string>; private secret: string; static generated: string; change(value: string): void; }\nexport const Port: DefineComponent<Props>;";
  expect(projectStudioApi(source)).toHaveLength(1);
  const rows = projectStudioApi(source, { inventory: true });
  expect(rows.filter(row => row.name === 'value').map(row => [row.type, row.branch])).toEqual([
    ['string', '/intersection:2/union:0'], ['string[]', '/intersection:2/union:1'],
  ]);
  expect(rows.find(row => row.owner === 'Props' && row.name === 'size')).toMatchObject({ requirement: 'Branch declaration', optionalInBranch: true });
  expect(rows.find(row => row.owner === 'Adapter' && row.name === 'size')).toMatchObject({ type: 'Signal<string>' });
  expect(rows.some(row => row.name === 'secret' || row.name === 'generated')).toBe(false);
  expect(rows.find(row => row.owner === 'Port')).toMatchObject({ requirement: 'Declared export', type: 'DefineComponent<Props>' });
});
