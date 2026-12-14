import { useId, type ComponentProps } from 'react';
import { Checkbox, type CheckboxProps } from '@vyrnforge/react/checkbox';
import { Radio, type RadioProps } from '@vyrnforge/react/radio';
import { tagIcon } from '@vyrnforge/icons/tag';
import { Icon } from '@vyrnforge/react/icon';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import checkboxStudio from '../../../../../../../product/components/interactive-controls/checkbox/docs/studio.json' with { type: 'json' };
import radioStudio from '../../../../../../../product/components/interactive-controls/radio/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, attribute, content, markup, snippet, iconImports, measurementSpecimen } from './helpers.mjs';

import type { Configuration } from '../../../../../playground-config.mjs';
import type { StudioAdapter } from '../model.ts';
type PreviewProps = ComponentProps<StudioAdapter['Preview']>;
type CheckboxConfig = Configuration & { label: string; selection: 'checked' | 'unchecked' | 'mixed'; size: NonNullable<CheckboxProps['size']> | 'inherit'; presentation: string; disabled: boolean; required: boolean; invalid: boolean };
type RadioConfig = Configuration & { selection: 'standard' | 'express'; size: NonNullable<RadioProps['size']> | 'inherit'; presentation: string; orientation: 'horizontal' | 'vertical'; disabled: boolean; required: boolean; invalid: boolean };

function CheckboxPreview({ config: configuration, update, report }: PreviewProps) {
  const config = configuration as CheckboxConfig;
  const labelId = useId();
  const descriptionId = labelId + '-description';
  const name = label(config, 'Include a gift receipt');
  const rich = config.presentation === 'label and description';
  const control = <Checkbox checked={config.selection === 'checked'} indeterminate={config.selection === 'mixed'}
    {...(config.size === 'inherit' ? {} : { size: config.size })} disabled={config.disabled} required={config.required}
    aria-invalid={config.invalid || undefined}
    {...(config.presentation === 'standalone' ? { 'aria-label': name } : {})}
    {...(rich ? { 'aria-labelledby': labelId, 'aria-describedby': descriptionId } : {})}
    onChange={e => { const checked = e.currentTarget.checked; update('selection', checked ? 'checked' : 'unchecked'); report?.('onChange', { checked }); }} />;
  // Keep the wrapper phrasing-only when the real input is nested in a label.
  const specimen = measurementSpecimen(control, 'span');
  if (config.presentation === 'standalone') return specimen;
  return <Flow as="label" direction="inline" align="center" gap="sm"
    style={{ columnGap: 'calc(var(--vf-space-xs) + var(--vf-space-xs) * var(--vf-docs-measurement-zoom, 1))', maxInlineSize: '100%' }}>
    {specimen}
    {config.presentation === 'icon label' ? <Icon icon={tagIcon} /> : null}
    {rich ? <span data-vf-flow="" data-vf-flow-direction="block" data-vf-flow-gap="xs">
      <Text as="span" id={labelId}>{name}</Text>
      <Text as="span" variant="body-sm" id={descriptionId}>A separate receipt without prices.</Text>
    </span> : <Text as="span">{name}</Text>}
  </Flow>;
}
export const checkboxPlayground = {
  recipeUnit: 'component:checkbox',
  studio: true,
  compactPresets: true,
  reportsValueChanges: true,
  measurementZoom: '2',
  measurementControls: () => ['size'],
  ...resolveStudioConfiguration(checkboxStudio.configuration),
  Preview: CheckboxPreview,
  source(configuration: Configuration) {
    const config = configuration as CheckboxConfig;
    const mixed = config.selection === 'mixed';
    const rich = config.presentation === 'label and description';
    const icon = config.presentation === 'icon label';
    const standalone = config.presentation === 'standalone';
    const name = label(config, 'Include a gift receipt');
    const checkbox = markup('Checkbox', [
      attribute('size', config.size, 'inherit'),
      mixed ? 'checked={selection === "checked"}' : flag('defaultChecked', config.selection === 'checked'),
      mixed ? 'indeterminate={selection === "mixed"}' : '', flag('disabled', config.disabled),
      flag('required', config.required), config.invalid ? 'aria-invalid="true"' : '',
      standalone ? attribute('aria-label', name) : '',
      rich ? 'aria-labelledby={labelId}' : '', rich ? 'aria-describedby={descriptionId}' : '',
      mixed ? 'onChange={event => setSelection(event.currentTarget.checked ? "checked" : "unchecked")}' : '',
    ]);
    const imports = [importLine('Checkbox', 'checkbox')];
    const hooks = [mixed ? 'useState' : '', rich ? 'useId' : ''].filter(Boolean);
    if (hooks.length) imports.unshift("import { " + hooks.join(', ') + " } from 'react';");
    const setup = [
      ...(mixed ? ['const [selection, setSelection] = useState<"unchecked" | "checked" | "mixed">("mixed");'] : []),
      ...(rich ? ['const labelId = useId();', 'const descriptionId = labelId + "-description";'] : []),
    ];
    if (standalone) return snippet(imports, checkbox, { setup });
    if (icon || rich) {
      imports.push(importLine('Flow', 'layout'));
      if (icon) imports.push(...iconImports('tagIcon', 'tag'));
      imports.push(importLine('Text', 'text'));
      const labelContent = rich
        ? markup('span', ['data-vf-flow=""', 'data-vf-flow-direction="block"', 'data-vf-flow-gap="xs"'], markup('Text', ['as="span"', 'id={labelId}'], content(name)) + '\n' +
          markup('Text', ['as="span"', 'variant="body-sm"', 'id={descriptionId}'], 'A separate receipt without prices.'))
        : '<Icon icon={tagIcon} />\n' + markup('Text', [], content(name));
      return snippet(imports, markup('Flow', ['as="label"', 'direction="inline"', 'align="center"', 'gap="sm"'], checkbox + '\n' + labelContent), { setup });
    }
    return snippet(imports, markup('label', [], checkbox + '\n' + content(name)), { setup });
  },
} satisfies StudioAdapter & { recipeUnit: string };

const radioOptions = ['standard', 'express'] as const;
const radioLabel = (value: typeof radioOptions[number]) => value === 'standard' ? 'Standard' : 'Express';
const radioDescription = (value: typeof radioOptions[number]) => value === 'standard' ? 'Arrives in 3–5 days.' : 'Arrives the next day.';
function RadioPreview({ config: configuration, update, report }: PreviewProps) {
  const config = configuration as RadioConfig;
  const name = useId();
  const rich = config.presentation === 'label and description';
  return <Flow as="fieldset" gap="sm" style={{ minInlineSize: 0 }}>
    <legend><Text as="strong">Delivery</Text></legend>
    <Flow direction={config.orientation === 'horizontal' ? 'inline' : 'block'} wrap="wrap" gap="sm">
      {radioOptions.map(value => {
        const id = name + '-' + value;
        return <Flow as="label" direction="inline" align="center" gap="sm" key={value}>
          <Radio name={name} value={value} {...(config.size === 'inherit' ? {} : { size: config.size })}
            checked={config.selection === value} disabled={config.disabled} required={config.required}
            aria-invalid={config.invalid || undefined}
            {...(rich ? { 'aria-labelledby': id, 'aria-describedby': id + '-description' } : {})}
            onChange={event => { if (event.currentTarget.checked) { update('selection', value); report?.('onChange', { value }); } }} />
          {config.presentation === 'icon label' ? <Icon icon={tagIcon} /> : null}
          {rich ? <span data-vf-flow="" data-vf-flow-direction="block" data-vf-flow-gap="xs">
            <Text id={id}>{radioLabel(value)}</Text>
            <Text id={id + '-description'} variant="body-sm">{radioDescription(value)}</Text>
          </span> : <Text as="span">{radioLabel(value)}</Text>}
        </Flow>;
      })}
    </Flow>
  </Flow>;
}
export const radioPlayground = {
  recipeUnit: 'component:radio',
  studio: true,
  compactPresets: true,
  reportsValueChanges: true,
  ...resolveStudioConfiguration(radioStudio.configuration),
  Preview: RadioPreview,
  source(configuration: Configuration) {
    const config = configuration as RadioConfig;
    const rich = config.presentation === 'label and description';
    const icon = config.presentation === 'icon label';
    const imports = [importLine('Radio', 'radio'), importLine('Flow', 'layout'), importLine('Text', 'text')];
    if (rich) imports.unshift("import { useId } from 'react';");
    if (icon) imports.push(...iconImports('tagIcon', 'tag'));
    const options = radioOptions.map(value => {
      const id = value + 'Id';
      const control = markup('Radio', ['name="delivery"', attribute('value', value),
        flag('defaultChecked', config.selection === value), attribute('size', config.size, 'inherit'),
        flag('disabled', config.disabled), flag('required', config.required),
        config.invalid ? 'aria-invalid="true"' : '',
        rich ? 'aria-labelledby={' + id + '}' : '', rich ? 'aria-describedby={' + id + ' + "-description"}' : '']);
      const label = rich
        ? markup('span', ['data-vf-flow=""', 'data-vf-flow-direction="block"', 'data-vf-flow-gap="xs"'],
          markup('Text', ['id={' + id + '}'], radioLabel(value)) + '\n' +
          markup('Text', ['id={' + id + ' + "-description"}', 'variant="body-sm"'], radioDescription(value)))
        : (icon ? '<Icon icon={tagIcon} />\n' : '') + markup('Text', [], radioLabel(value));
      return markup('Flow', ['as="label"', 'direction="inline"', 'align="center"', 'gap="sm"'], control + '\n' + label);
    });
    return snippet(imports, markup('Flow', ['as="fieldset"', 'gap="sm"'],
      '<legend><Text as="strong">Delivery</Text></legend>\n' +
      markup('Flow', ['gap="sm"', ...(config.orientation === 'horizontal' ? ['direction="inline"', 'wrap="wrap"'] : [])], options.join('\n'))),
      { setup: rich ? ['const standardId = useId();', 'const expressId = useId();'] : [] });
  },
} satisfies StudioAdapter & { recipeUnit: string };
