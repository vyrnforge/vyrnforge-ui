import { colors, tokens, ThemeScope } from '@vyrnforge/react';
import { Input } from '@vyrnforge/react/input';
import { Select } from '@vyrnforge/react/select';
import { Autocomplete } from '@vyrnforge/react/combobox';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { Textarea } from '@vyrnforge/react/textarea';
import { TextField } from '@vyrnforge/react/text-field';
import { NumberField } from '@vyrnforge/react/number-field';
import { createElement as h, useId, useState, useEffect, useRef } from 'react';
import { Button, Fab } from '@vyrnforge/react/button';
import { Checkbox } from '@vyrnforge/react/checkbox';
import { Switch } from '@vyrnforge/react/switch';
import { checkIcon } from '@vyrnforge/icons/check';
import { closeIcon } from '@vyrnforge/icons/close';
import { moonIcon } from '@vyrnforge/icons/moon';
import { sunIcon } from '@vyrnforge/icons/sun';
import { Radio } from '@vyrnforge/react/radio';
import { Rating } from '@vyrnforge/react/rating';
import { heartIcon } from '@vyrnforge/icons/heart';
import { Slider } from '@vyrnforge/react/slider';
import { TooltipRoot, TooltipTrigger, TooltipContent } from '@vyrnforge/react/tooltip';
import { Avatar } from '@vyrnforge/react/avatar';
import { Badge } from '@vyrnforge/react/badge';
import { Chip } from '@vyrnforge/react/chip';
import { Backdrop } from '@vyrnforge/react/backdrop';
import { StatusIndicator } from '@vyrnforge/react/status-indicator';
import { Alert } from '@vyrnforge/react/alert';
import { DialogHeader, DialogBody, DialogFooter, DialogRoot, DialogTitle, DialogDescription, DialogClose } from '@vyrnforge/react/dialog';
import { AlertDialogHeader, AlertDialogBody, AlertDialogFooter, AlertDialogRoot, AlertDialogTitle, AlertDialogDescription, AlertDialogCancel, AlertDialogAction } from '@vyrnforge/react/alert-dialog';
import { DrawerHeader, DrawerBody, DrawerFooter, DrawerRoot, DrawerTitle, DrawerDescription, DrawerClose } from '@vyrnforge/react/drawer';
import { ToastViewport, ToastRoot, ToastTitle, ToastDescription, ToastClose } from '@vyrnforge/react/toast';

import { Loading, LoadingIndicator, LoadingCustom } from '@vyrnforge/react/loading';
import { Skeleton } from '@vyrnforge/react/skeleton';
import { Progress } from '@vyrnforge/react/progress';
import { ToggleButton } from '@vyrnforge/react/toggle-button';
import { Divider } from '@vyrnforge/react/divider';
import { List, ListItem } from '@vyrnforge/react/list';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';
import { tagIcon } from '@vyrnforge/icons/tag';
import { trashIcon } from '@vyrnforge/icons/trash';
import { chevronRightIcon } from '@vyrnforge/icons/chevron-right';
import { Icon } from '@vyrnforge/react/icon';
import { userIcon } from '@vyrnforge/icons/user';
import { infoIcon } from '@vyrnforge/icons/info';
import { AutoGrid, Flow, Float } from '@vyrnforge/react/layout';
import { SideNav, SideNavGroup, SideNavGroupLabel, SideNavList, SideNavItem, SideNavLink, SideNavBranch, SideNavBranchTrigger, SideNavBranchContent } from '@vyrnforge/react/side-nav';
import { homeIcon } from '@vyrnforge/icons/home';
import { folderIcon } from '@vyrnforge/icons/folder';
import { settingsIcon } from '@vyrnforge/icons/settings';
import { Text } from '@vyrnforge/react/text';
import { TabsRoot, TabsList, TabsTab, TabsPanel } from '@vyrnforge/react/tabs';
import { editIcon } from '@vyrnforge/icons/edit';
import { copyIcon } from '@vyrnforge/icons/copy';
import { downloadIcon } from '@vyrnforge/icons/download';
import { moreHorizontalIcon } from '@vyrnforge/icons/more-horizontal';
import { chevronDownIcon } from '@vyrnforge/icons/chevron-down';
import { fileIcon } from '@vyrnforge/icons/file';
import { MenuRoot, MenuTrigger, MenuContent, MenuItem, MenuSeparator } from '@vyrnforge/react/menu';
import { MenubarRoot, MenubarMenu, MenubarTrigger, MenubarContent, MenubarItem } from '@vyrnforge/react/menubar';
import { ContextMenuRoot, ContextMenuTrigger, ContextMenuContent, ContextMenuItem } from '@vyrnforge/react/context-menu';
import { jsxText } from './playground-config.mjs';

const text = (key, label, value) => ({ kind: 'text', key, label, default: value });
const bool = (key, label) => ({ kind: 'boolean', key, label, default: false });
const choice = (key, label, value, options) => ({ kind: 'choice', key, label, default: value,
  options: options.map(option => ({ value: option, label: option })) });
const importLine = (component, path) => "import { " + component + " } from '@vyrnforge/react/" + path + "';";
const label = (config, fallback) => config.label.trim() || fallback;
// Author concise JSX, with expression escaping only when needed for literal strings.
const flag = (name, enabled) => enabled ? name : '';
const quoted = value => typeof value === 'string' && !/["&<>{}\r\n]/.test(value)
  ? '"' + value + '"' : jsxText(value);
const attribute = (name, value, defaultValue) => value === defaultValue ? '' : name + '=' + quoted(value);
const content = value => /^[^&<>{}\r\n]+$/.test(value) && value === value.trim() ? value : jsxText(value);
const indent = (value, spaces) => value.split('\n').map(line => ' '.repeat(spaces) + line).join('\n');
function markup(name, attributes, children) {
  const props = attributes.filter(Boolean);
  const opening = '<' + name + (props.length ? ' ' + props.join(' ') : '');
  const multiline = props.length > 1 && opening.length > 72;
  const start = multiline ? '<' + name + '\n' + props.map(prop => '  ' + prop).join('\n') + '\n' : opening;
  if (children === undefined) return start + (multiline ? '/>' : ' />');
  const end = '</' + name + '>';
  if (!children.includes('\n') && !children.startsWith('<') && !multiline && start.length + children.length + end.length < 88) {
    return start + '>' + children + end;
  }
  return start + '>\n' + indent(children, 2) + '\n' + end;
}
// Pure snippets are JSX to paste inside an existing React component. Only examples
// whose selected behavior needs state/callbacks include a minimal component function.
function snippet(imports, jsx, { setup = [], signature } = {}) {
  const body = signature || setup.length
    ? ['export function Example(' + (signature ?? '') + ') {',
      ...setup.map(line => '  ' + line), '  return (', indent(jsx, 4), '  );', '}'].join('\n')
    : jsx;
  return [...new Set(imports), '', body].join('\n');
}
const iconImports = (symbol, path) => [
  importLine('Icon', 'icon'), "import { " + symbol + " } from '@vyrnforge/icons/" + path + "';",
];

function buttonProps(config) {
  return { type: 'button', variant: config.variant, size: config.size, disabled: config.disabled, loading: config.loading,
    ...(config.artwork === 'icon only' ? { iconOnly: true, 'aria-label': label(config, 'Save changes') } : {}) };
}
// Documentation-only layout reservation. The transformed inner wrapper
// magnifies the single live component without changing its own CSS or props.
function measurementSpecimen(action, as = 'div') {
  return h(as,{'data-vf-docs-measurement-reservation':''},
    h(as,{'data-vf-docs-measurement-magnifier':''},action));
}

function ButtonPreview({ config, report }) {
  const [count, setCount] = useState(0);
  const activate = () => { setCount(n => n + 1); report?.('onClick', { presentation: config.presentation }); };
  if (config.presentation === 'fab') {
    const name = label(config, 'Save bookmark');
    const action = h(Fab, { size: config.size, variant: config.fabVariant,
      shape: config.shape, tone: config.tone, extended: config.extended, loading: config.loading,
      disabled: config.disabled, 'aria-label': config.extended ? undefined : name,
      onClick: activate },
      config.trailing && config.extended ? name : null, h(Icon, { icon: bookmarkIcon }),
      !config.trailing && config.extended ? name : null);
    return h(Flow, { gap: 'sm', align: 'center', style: { inlineSize: '100%', minInlineSize: 0 } },
      config.placement === 'inline' ? measurementSpecimen(action) : h('div', { style: { position: 'relative', minBlockSize: '12rem', inlineSize: '100%', border: '1px solid currentColor' } },
        h(Float, { placement: config.placement, blockOffset: config.offset, inlineOffset: config.offset }, measurementSpecimen(action))),
      h(Text, { role: 'status', variant: 'body-sm', className: 'vf-docs-playground-feedback' }, count ? 'Activations: ' + count : ''));
  }
  return h(Flow, { align: 'center', gap: 'sm', className: 'vf-docs-button-specimen' },
    measurementSpecimen(h(Button, { ...buttonProps(config), onClick: activate },
      config.artwork !== 'none' ? h(Icon, { icon: bookmarkIcon }) : null,
      config.artwork !== 'icon only' ? label(config, 'Save changes') : null)),
    h(Text, { role: 'status', variant: 'body-sm', className: 'vf-docs-playground-feedback' }, count ? 'Activations: ' + count : ''));
}
const buttonIconPreset = { label: 'With icon', values: { artwork: 'icon', size: 'lg' } };
export const buttonPlayground = {
  studio: true,
  measurementPreset: buttonIconPreset,
  measurementZoom: '2',
  measurementControls: config => [config.presentation==='fab'?'fabVariant':'variant','size'],
  measurementToggles: config => config.presentation==='fab'?[]:[{key:'artwork',on:'icon',off:'none',label:'Icon',accessibleLabel:'Measurement inline icon'}],
  sections: [
    { label: 'Appearance', keys: ['presentation','variant','fabVariant','size','shape','tone','extended'] },
    { label: 'Content', keys: ['label','artwork','trailing'] },
    { label: 'Behavior', keys: ['disabled','loading'] },
    { label: 'Placement', keys: ['placement','offset'] },
  ],
  fields: [text('label', 'Label', 'Save changes'),
    choice('presentation', 'Presentation', 'button', ['button', 'fab']),
    { ...choice('shape', 'FAB shape', 'rounded', ['rounded','round','square']), hideWhenUnavailable: true, available: c => c.presentation === 'fab' },
    { ...choice('tone', 'FAB tone', 'accent', ['accent','neutral','success','danger','warning','info']), hideWhenUnavailable: true, available: c => c.presentation === 'fab' },
    { ...bool('extended', 'Extended FAB'), hideWhenUnavailable: true, available: c => c.presentation === 'fab' },
    { ...bool('trailing', 'Trailing icon'), hideWhenUnavailable: true, available: c => c.presentation === 'fab' && c.extended },
    { ...choice('placement', 'Placement', 'inline', ['inline','top-start','top-end','bottom-start','bottom-end']), hideWhenUnavailable: true, available: c => c.presentation === 'fab' },
    { ...text('offset', 'Placement offset', '1rem'), hideWhenUnavailable: true, available: c => c.presentation === 'fab' && c.placement !== 'inline' },
    { ...choice('variant', 'Variant', 'primary', ['primary', 'secondary', 'ghost']), hideWhenUnavailable: true, available: c => c.presentation === 'button' },
    { ...choice('fabVariant', 'FAB variant', 'primary', ['primary', 'secondary']), hideWhenUnavailable: true, available: c => c.presentation === 'fab' },
    choice('size', 'Size', 'md', ['sm', 'md', 'lg']),
    bool('disabled', 'Disabled'), bool('loading', 'Loading'),
    { ...choice('artwork', 'Artwork', 'none', ['none', 'icon', 'icon only']), hideWhenUnavailable: true, available: c => c.presentation === 'button' }],
  presets: [buttonIconPreset, { label: 'Icon only', values: { artwork: 'icon only', label: 'Bookmark' } }, { label: 'Busy and disabled', values: { loading: true, disabled: true } }, { label: 'Floating action', values: { presentation: 'fab', placement: 'bottom-end', label: 'Save bookmark' } }, { label: 'Extended FAB', values: { presentation: 'fab', extended: true, label: 'Create project' } }],
  Preview: ButtonPreview,
  source(config) {
    if (config.presentation === 'fab') {
      const name = label(config, 'Save bookmark');
      const artwork = '<Icon icon={bookmarkIcon} />';
      const children = config.extended ? (config.trailing ? content(name) + '\n' + artwork : artwork + '\n' + content(name)) : artwork;
      const action = markup('Fab', [attribute('size', config.size, 'md'),
        attribute('variant', config.fabVariant, 'primary'),
        attribute('shape', config.shape, 'rounded'), attribute('tone', config.tone, 'accent'),
        flag('extended', config.extended), flag('disabled', config.disabled), flag('loading', config.loading),
        config.extended ? '' : attribute('aria-label', name)], children);
      const imports = [importLine('Fab', 'button'), ...iconImports('bookmarkIcon', 'bookmark')];
      if (config.placement === 'inline') return snippet(imports, action);
      return snippet([...imports, importLine('Float', 'layout')],
        markup('div', ['style={{ position: "relative", minHeight: "12rem" }}'],
          markup('Float', [attribute('placement', config.placement, 'bottom-end'),
            attribute('blockOffset', config.offset, '1rem'), attribute('inlineOffset', config.offset, '1rem')], action)));
    }
    const props = buttonProps(config);
    return snippet([importLine('Button', 'button'),
      ...(config.artwork !== 'none' ? iconImports('bookmarkIcon', 'bookmark') : [])],
    markup('Button', ['type="button"', attribute('variant', props.variant, 'primary'),
      attribute('size', props.size, 'md'), flag('disabled', props.disabled), flag('loading', props.loading),
      flag('iconOnly', props.iconOnly), props.iconOnly ? attribute('aria-label', props['aria-label']) : ''],
    [config.artwork !== 'none' ? '<Icon icon={bookmarkIcon} />' : '',
      props.iconOnly ? '' : content(label(config, 'Save changes'))].filter(Boolean).join('\n')));
  },
};

function CheckboxPreview({ config, update }) {
  const labelId = useId();
  const descriptionId = labelId + '-description';
  const name = label(config, 'Include a gift receipt');
  const rich = config.presentation === 'label and description';
  const control = h(Checkbox, { checked: config.selection === 'checked', indeterminate: config.selection === 'mixed',
    size: config.size, disabled: config.disabled, required: config.required,
    ...(config.presentation === 'standalone' ? { 'aria-label': name } : {}),
    ...(rich ? { 'aria-labelledby': labelId, 'aria-describedby': descriptionId } : {}),
    onChange: e => update('selection', e.currentTarget.checked ? 'checked' : 'unchecked') });
  // Keep the wrapper phrasing-only when the real input is nested in a label.
  const specimen = measurementSpecimen(control, 'span');
  if (config.presentation === 'standalone') return specimen;
  return h(Flow, { as: 'label', direction: 'inline', align: 'center', gap: 'sm',
    style: { columnGap: 'calc(var(--vf-space-xs) + var(--vf-space-xs) * var(--vf-docs-measurement-zoom, 1))', maxInlineSize: '100%' } }, specimen,
    config.presentation === 'icon label' ? h(Icon, { icon: tagIcon }) : null,
    rich ? h('span', { 'data-vf-flow': '', 'data-vf-flow-direction': 'block', 'data-vf-flow-gap': 'xs' },
      h(Text, { as: 'span', id: labelId }, name),
      h(Text, { as: 'span', variant: 'body-sm', id: descriptionId }, 'A separate receipt without prices.'))
      : h(Text, { as: 'span' }, name));
}
export const checkboxPlayground = {
  studio: true,
  measurementZoom: '2',
  measurementControls: () => ['size'],
  sections: [{"label":"Appearance","keys":["size","presentation"]},{"label":"Content","keys":["label"]},{"label":"State","keys":["selection","disabled","required"]}],
  fields: [text('label', 'Label', 'Include a gift receipt'),
    choice('presentation', 'Presentation', 'label', ['standalone', 'label', 'icon label', 'label and description']),
    choice('size', 'Size', 'md', ['sm', 'md', 'lg']),
    choice('selection', 'State', 'unchecked', ['unchecked', 'checked', 'mixed']),
    bool('disabled', 'Disabled'), bool('required', 'Required')],
  presets: [{"label":"Mixed selection","values":{"selection":"mixed"}},{"label":"Rich label","values":{"presentation":"label and description"}}],
  Preview: CheckboxPreview,
  source(config) {
    const mixed = config.selection === 'mixed';
    const rich = config.presentation === 'label and description';
    const icon = config.presentation === 'icon label';
    const standalone = config.presentation === 'standalone';
    const name = label(config, 'Include a gift receipt');
    const checkbox = markup('Checkbox', [
      attribute('size', config.size, 'md'),
      mixed ? 'checked={selection === "checked"}' : flag('defaultChecked', config.selection === 'checked'),
      mixed ? 'indeterminate={selection === "mixed"}' : '', flag('disabled', config.disabled),
      flag('required', config.required),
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
};

const radioOptions = ['standard', 'express'];
const radioLabel = value => value === 'standard' ? 'Standard' : 'Express';
const radioDescription = value => value === 'standard' ? 'Arrives in 3–5 days.' : 'Arrives the next day.';
function RadioPreview({ config, update }) {
  const name = useId();
  const rich = config.presentation === 'label and description';
  return h(Flow, { as: 'fieldset', gap: 'sm', style: { minInlineSize: 0 } },
    h('legend', null, h(Text, { as: 'strong' }, 'Delivery')),
    h(Flow, { direction: config.orientation === 'horizontal' ? 'inline' : 'block', wrap: 'wrap', gap: 'sm' },
      ...radioOptions.map(value => {
        const id = name + '-' + value;
        return h(Flow, { as: 'label', direction: 'inline', align: 'center', gap: 'sm', key: value },
          h(Radio, { name, value, size: config.size, checked: config.selection === value, disabled: config.disabled,
            required: config.required, 'aria-invalid': config.invalid || undefined,
            ...(rich ? { 'aria-labelledby': id, 'aria-describedby': id + '-description' } : {}),
            onChange: () => update('selection', value) }),
          config.presentation === 'icon label' ? h(Icon, { icon: tagIcon }) : null,
          rich ? h('span', { 'data-vf-flow': '', 'data-vf-flow-direction': 'block', 'data-vf-flow-gap': 'xs' },
            h(Text, { id }, radioLabel(value)),
            h(Text, { id: id + '-description', variant: 'body-sm' }, radioDescription(value))) :
            h(Text, { as: 'span' }, radioLabel(value)));
      })));
}
export const radioPlayground = {
  studio: true,
  sections: [{"label":"Appearance","keys":["size","orientation","presentation"]},{"label":"State","keys":["selection","disabled","required","invalid"]}],
  fields: [choice('size', 'Size', 'md', ['sm', 'md', 'lg']),
    choice('selection', 'Selected option', 'standard', ['none', 'standard', 'express']),
    choice('orientation', 'Layout', 'vertical', ['vertical', 'horizontal']),
    choice('presentation', 'Presentation', 'label', ['label', 'icon label', 'label and description']),
    bool('disabled', 'Disabled'), bool('required', 'Required'), bool('invalid', 'Invalid')],
  presets: [{"label":"Horizontal choices","values":{"orientation":"horizontal"}},{"label":"Rich labels","values":{"presentation":"label and description"}}],
  Preview: RadioPreview,
  source(config) {
    const rich = config.presentation === 'label and description';
    const icon = config.presentation === 'icon label';
    const imports = [importLine('Radio', 'radio'), importLine('Flow', 'layout'), importLine('Text', 'text')];
    if (rich) imports.unshift("import { useId } from 'react';");
    if (icon) imports.push(...iconImports('tagIcon', 'tag'));
    const options = radioOptions.map(value => {
      const id = value + 'Id';
      const control = markup('Radio', ['name="delivery"', attribute('value', value),
        flag('defaultChecked', config.selection === value), attribute('size', config.size, 'md'),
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
};

function avatarProps(config) {
  return { name: label(config, 'Ada Lovelace'), size: config.size, shape: config.shape,
    decorative: config.decorative, appearance: config.appearance,
    ...(config.appearance === 'icon' ? { icon: h(Icon, { icon: userIcon }) } :
      config.initials.trim() ? { initials: config.initials } : {}) };
}
function AvatarPreview({ config }) {
  const props = avatarProps(config);
  return h(Flow, { align: 'center', gap: 'sm' }, measurementSpecimen(h(Avatar, props)),
    config.decorative ? h(Text, null, props.name) : null);
}
export const avatarPlayground = {
  studio: true,
  measurementZoom: '2',
  measurementControls: () => ['size', 'shape'],
  sections: [{"label":"Appearance","keys":["appearance","size","shape"]},{"label":"Identity","keys":["label","initials","decorative"]}],
  fields: [text('label', 'Name', 'Ada Lovelace'),
    choice('appearance', 'Appearance', 'letter', ['letter', 'icon']),
    { ...text('initials', 'Custom initials', ''), available: config => config.appearance === 'letter' },
    choice('size', 'Size', 'md', ['sm', 'md', 'lg']),
    choice('shape', 'Shape', 'rounded', ['rounded', 'square']), bool('decorative', 'Decorative (name shown nearby)')],
  presets: [{"label":"Initials","values":{"initials":"AL","shape":"square"}},{"label":"Icon fallback","values":{"appearance":"icon"}}],
  Preview: AvatarPreview,
  source(config) {
    const props = avatarProps(config);
    const icon = config.appearance === 'icon';
    const avatar = markup('Avatar', [attribute('name', props.name), attribute('size', props.size, 'md'),
      attribute('shape', props.shape, 'rounded'), flag('decorative', props.decorative),
      icon ? 'appearance="icon"' : '', icon ? 'icon={<Icon icon={userIcon} />}' : attribute('initials', props.initials, undefined)]);
    return snippet([importLine('Avatar', 'avatar'), ...(icon ? iconImports('userIcon', 'user') : [])],
      props.decorative ? '<>\n' + indent(avatar + '\n<span>' + content(props.name) + '</span>', 2) + '\n</>' : avatar);
  },
};

const number = (key, label, value, min, max) => ({ kind: 'number', key, label, default: value, min, max, step: 1 });
function badgeProps(config) {
  return { variant: config.variant, tone: config.tone, size: config.size,
    ...(config.variant === 'standard' ? { badgeContent: config.count, max: config.max, showZero: config.showZero } : {}),
    invisible: config.invisible,
    anchorOrigin: { vertical: config.vertical, horizontal: config.horizontal } };
}
function badgeName(config) {
  if (config.invisible || (config.variant === 'standard' && config.count === 0 && !config.showZero)) return 'Inbox';
  return config.variant === 'dot' ? 'Inbox, unread messages' : 'Inbox, ' + config.count + ' unread messages';
}
function BadgePreview({ config }) {
  return h(Badge, badgeProps(config),
    h(Button, { type: 'button', 'aria-label': badgeName(config), variant: 'secondary' }, 'Inbox'));
}
export const badgePlayground = {
  studio: true,
  sections: [{"label":"Appearance","keys":["variant","tone","size","vertical","horizontal"]},{"label":"Count","keys":["count","max","showZero","invisible"]}],
  fields: [choice('variant', 'Variant', 'standard', ['standard', 'dot']),
    choice('tone', 'Tone', 'neutral', ['neutral', 'accent', 'danger']),
    choice('size', 'Size', 'md', ['sm', 'md', 'lg']),
    { ...number('count', 'Count', 4, 0, 999), available: config => config.variant === 'standard' },
    { ...number('max', 'Maximum display count', 99, 1, 999), available: config => config.variant === 'standard' },
    { ...bool('showZero', 'Show zero'), available: config => config.variant === 'standard' },
    bool('invisible', 'Invisible'),
    choice('vertical', 'Vertical position', 'top', ['top', 'bottom']),
    choice('horizontal', 'Horizontal position', 'end', ['start', 'end'])],
  presets: [{"label":"Overflow count","values":{"count":125,"max":99}},{"label":"Status dot","values":{"variant":"dot","tone":"danger"}}],
  Preview: BadgePreview,
  source(config) {
    const props = badgeProps(config);
    return snippet([importLine('Badge', 'badge'), importLine('Button', 'button')],
      markup('Badge', [attribute('variant', props.variant, 'standard'),
        props.variant === 'standard' ? attribute('badgeContent', props.badgeContent) : '',
        props.variant === 'standard' ? attribute('max', props.max, 99) : '',
        flag('showZero', props.showZero), attribute('tone', props.tone, 'neutral'),
        attribute('size', props.size, 'md'), flag('invisible', props.invisible),
        config.vertical !== 'top' || config.horizontal !== 'end'
          ? 'anchorOrigin={{ vertical: ' + JSON.stringify(config.vertical) + ', horizontal: ' + JSON.stringify(config.horizontal) + ' }}' : ''],
      markup('Button', ['type="button"', 'variant="secondary"', attribute('aria-label', badgeName(config))], 'Inbox')));
  },
};

function chipProps(config, destination) {
  return { children: label(config, 'Engineering'), variant: config.variant, size: config.size,
    tone: config.tone, disabled: config.disabled, wrap: config.wrap,
    ...(config.mode === 'link' ? { href: destination } : {}),
    ...(config.mode === 'selectable' ? { selectable: true, selected: config.selected } : {}),
    ...(config.artwork === 'icon' ? { leading: h(Icon, { icon: tagIcon, size: 'sm' }) } : {}),
    ...(config.artwork === 'avatar' ? { leading: h(Avatar, { name: 'Engineering', decorative: true, size: 'sm' }) } : {}),
    ...(config.artwork === 'trailing' ? { trailing: h(Icon, { icon: chevronRightIcon, size: 'sm' }) } : {}),
    ...(config.removable ? { removeLabel: 'Remove ' + label(config, 'Engineering'),
      ...(config.customRemove ? { removeIcon: h(Icon, { icon: trashIcon, size: 'sm' }) } : {}) } : {}) };
}
function ChipPreview({ config, update, report }) {
  const destination = useId();
  const restore = useRef(null);
  const root = useRef(null);
  const shouldFocus = useRef(false);
  const [visible, setVisible] = useState(true);
  const [clicks, setClicks] = useState(0);
  useEffect(() => {
    if (!visible) restore.current?.focus();
    else if (shouldFocus.current) {
      shouldFocus.current = false;
      root.current?.querySelector('button:not(:disabled), a[href]')?.focus();
    }
  }, [visible]);
  return h(Flow, { align: 'center', gap: 'sm' },
    visible ? h(Chip, { ...chipProps(config, '#' + destination), ref: root,
      ...(config.mode === 'action' ? { onClick: () => { setClicks(n => n + 1); report?.('onClick'); } } : {}),
      ...(config.mode === 'selectable' ? { onSelectedChange: value => update('selected', value) } : {}),
      ...(config.removable ? { onRemove: () => { setVisible(false); report?.('onRemove'); } } : {}) })
      : h(Button, { ref: restore, type: 'button', variant: 'secondary', onClick: () => {
        shouldFocus.current = true; setVisible(true);
      } }, 'Restore'),
    h(Text, { role: 'status', variant: 'body-sm', className: 'vf-docs-playground-feedback' }, !visible ? 'Chip removed' :
      config.mode === 'action' && clicks ? 'Activations: ' + clicks : ''),
    config.mode === 'link' ? h(Text, { as: 'p', id: destination, tabIndex: -1, variant: 'body-sm' }, 'Link example destination') : null);
}
export const chipPlayground = {
  studio: true,
  sections: [{"label":"Appearance","keys":["variant","size","tone","wrap"]},{"label":"Content","keys":["label","artwork"]},{"label":"Behavior","keys":["mode","removable","customRemove","selected","disabled"]}],
  fields: [text('label', 'Label', 'Engineering'),
    choice('variant', 'Variant', 'filled', ['filled', 'outlined']),
    choice('size', 'Size', 'md', ['sm', 'md', 'lg']),
    choice('tone', 'Tone', 'neutral', ['neutral', 'accent', 'danger', 'success', 'warning', 'info']),
    choice('mode', 'Mode', 'static', ['static', 'action', 'selectable', 'link']),
    choice('artwork', 'Artwork', 'none', ['none', 'icon', 'avatar', 'trailing']),
    bool('removable', 'Deletable'),
    { ...bool('customRemove', 'Custom delete icon'), available: config => config.removable },
    { ...bool('selected', 'Selected'), available: config => config.mode === 'selectable' },
    { ...bool('disabled', 'Disabled'), available: config => config.mode !== 'static' || config.removable },
    bool('wrap', 'Multiline')],
  presets: [{"label":"Selectable filter","values":{"mode":"selectable","selected":true}},{"label":"Removable avatar","values":{"artwork":"avatar","removable":true}},{"label":"Action with removal","values":{"mode":"action","removable":true,"customRemove":true}}],
  Preview: ChipPreview,
  source(config) {
    const props = chipProps(config, '#chip-destination');
    const callbacks = [
      ...(config.mode === 'action' ? ['onClick'] : []), ...(config.removable ? ['onRemove'] : []),
    ];
    return snippet([importLine('Chip', 'chip'),
      ...(config.artwork === 'icon' ? iconImports('tagIcon', 'tag') : []),
      ...(config.artwork === 'trailing' ? iconImports('chevronRightIcon', 'chevron-right') : []),
      ...(config.removable && config.customRemove ? iconImports('trashIcon', 'trash') : []),
      ...(config.artwork === 'avatar' ? [importLine('Avatar', 'avatar')] : [])],
    markup('Chip', [attribute('variant', props.variant, 'filled'), attribute('size', props.size, 'md'),
      attribute('tone', props.tone, 'neutral'), flag('disabled', props.disabled), flag('wrap', props.wrap),
      config.mode === 'link' ? attribute('href', props.href) : '',
      config.mode === 'action' ? 'onClick={onClick}' : '',
      flag('selectable', config.mode === 'selectable'), flag('defaultSelected', config.mode === 'selectable' && config.selected),
      config.artwork === 'icon' ? 'leading={<Icon icon={tagIcon} size="sm" />}' : '',
      config.artwork === 'avatar' ? 'leading={<Avatar name="Engineering" decorative size="sm" />}' : '',
      config.artwork === 'trailing' ? 'trailing={<Icon icon={chevronRightIcon} size="sm" />}' : '',
      config.removable ? 'onRemove={onRemove}' : '', config.removable ? attribute('removeLabel', props.removeLabel) : '',
      config.removable && config.customRemove ? 'removeIcon={<Icon icon={trashIcon} size="sm" />}' : ''], content(props.children)),
    callbacks.length ? {
      signature: '{ ' + callbacks.join(', ') + ' }: { ' + callbacks.map(name => name + ': () => void').join('; ') + ' }',
    } : {});
  },
};

const toggleLabel = config => label(config, 'Bookmark article');
function TogglePreview({ config, update }) {
  return measurementSpecimen(h(ToggleButton, { pressed: config.pressed, size: config.size, disabled: config.disabled,
    onPressedChange: pressed => update('pressed', pressed),
    ...(config.iconOnly ? { iconOnly: true, 'aria-label': toggleLabel(config) } : {}) },
    config.iconOnly ? h(Icon, { icon: bookmarkIcon, variant: config.pressed ? 'filled' : 'outlined' }) : toggleLabel(config)));
}
export const togglePlayground = {
  studio: true,
  measurementZoom: '2',
  measurementControls: () => ['size'],
  sections: [{"label":"Appearance","keys":["size","iconOnly","label"]},{"label":"State","keys":["pressed","disabled"]}],
  fields: [text('label', 'Label', 'Bookmark article'), choice('size', 'Size', 'md', ['sm', 'md', 'lg']),
    bool('pressed', 'Pressed'), bool('disabled', 'Disabled'), bool('iconOnly', 'Icon only')],
  presets: [{"label":"Pressed bookmark","values":{"pressed":true,"iconOnly":true}},{"label":"Disabled","values":{"disabled":true}}],
  Preview: TogglePreview,
  source(config) {
    const controlled = config.iconOnly;
    return snippet([...(controlled ? ["import { useState } from 'react';"] : []),
      importLine('ToggleButton', 'toggle-button'),
      ...(controlled ? iconImports('bookmarkIcon', 'bookmark') : [])],
    markup('ToggleButton', [controlled ? 'pressed={pressed}' : flag('defaultPressed', config.pressed),
      controlled ? 'onPressedChange={setPressed}' : '', attribute('size', config.size, 'md'),
      flag('disabled', config.disabled), flag('iconOnly', config.iconOnly),
      config.iconOnly ? attribute('aria-label', toggleLabel(config)) : ''],
    controlled ? '<Icon icon={bookmarkIcon} variant={pressed ? "filled" : "outlined"} />' : content(toggleLabel(config))),
    controlled ? { setup: ['const [pressed, setPressed] = useState(' + config.pressed + ');'] } : {});
  },
};
function dividerProps(config) {
  return { orientation: config.orientation, textAlign: config.textAlign,
    ...(config.orientation === 'vertical' && config.label.trim() ? { textDirection: config.textDirection } : {}),
    children: config.label };
}
function DividerPreview({ config }) {
  return h(Flow, { direction: config.orientation === 'vertical' ? 'inline' : 'block',
    gap: 'md', style: { inlineSize: '100%', maxInlineSize: '20rem' } },
    h(Text, null, 'Draft'), h(Divider, dividerProps(config)), h(Text, null, 'Published'));
}
export const dividerPlayground = {
  studio: true,
  sections: [{"label":"Appearance","keys":["orientation","textAlign","textDirection"]},{"label":"Content","keys":["label"]}],
  fields: [text('label', 'Label', 'OR'), choice('orientation', 'Orientation', 'horizontal', ['horizontal', 'vertical']),
    { ...choice('textAlign', 'Label alignment', 'center', ['start', 'center', 'end']), available: config => Boolean(config.label.trim()) },
    { ...choice('textDirection', 'Label direction', 'top-to-bottom', ['top-to-bottom', 'bottom-to-top', 'horizontal']),
      available: config => config.orientation === 'vertical' && Boolean(config.label.trim()) }],
  presets: [{"label":"Vertical label","values":{"orientation":"vertical"}},{"label":"Decorative line","values":{"label":""}}],
  Preview: DividerPreview,
  source(config) {
    const props = dividerProps(config);
    return snippet([importLine('Divider', 'divider')],
      markup('Divider', [attribute('orientation', props.orientation, 'horizontal'),
        config.label.trim() ? attribute('textAlign', props.textAlign, 'center') : '',
        props.textDirection ? attribute('textDirection', props.textDirection, 'top-to-bottom') : ''],
      config.label.trim() ? content(config.label) : undefined));
  },
};
const listItems = ['Design tokens', 'Components', 'Documentation'];
function listProps(config) {
  return { as: config.as, variant: config.variant, size: config.size, spacing: config.spacing,
    marker: config.marker, gutter: config.gutter, dividerInset: config.dividerInset };
}
function ListPreview({ config }) {
  return h(List, { ...listProps(config), 'aria-label': 'Project areas', style: { inlineSize: '100%', maxInlineSize: '20rem' } },
    ...listItems.map(item => h(ListItem, { key: item }, item)));
}
export const listPlayground = {
  studio: true,
  sections: [{"label":"Appearance","keys":["variant","size","spacing","gutter","dividerInset"]},{"label":"Semantics","keys":["as","marker"]}],
  fields: [choice('as', 'List type', 'ul', ['ul', 'ol']),
    choice('variant', 'Variant', 'plain', ['plain', 'divided', 'bordered']),
    choice('size', 'Size', 'md', ['sm', 'md', 'lg']),
    choice('spacing', 'Spacing', 'none', ['none', 'sm', 'md', 'lg']),
    choice('marker', 'Markers', 'none', ['none', 'auto']),
    choice('gutter', 'Gutter', 'auto', ['auto', 'none', 'sm', 'md', 'lg']),
    { ...choice('dividerInset', 'Divider inset', 'none', ['none', 'gutter']), available: config => config.variant !== 'plain' }],
  presets: [{"label":"Ordered list","values":{"as":"ol","marker":"auto"}},{"label":"Divided list","values":{"variant":"divided","dividerInset":"gutter","gutter":"lg"}}],
  Preview: ListPreview,
  source(config) {
    const props = listProps(config);
    return snippet(["import { List, ListItem } from '@vyrnforge/react/list';"],
      markup('List', [attribute('as', props.as, 'ul'), attribute('variant', props.variant, 'plain'),
        attribute('size', props.size, 'md'), attribute('spacing', props.spacing, 'none'),
        attribute('marker', props.marker, 'none'), attribute('gutter', props.gutter, 'auto'),
        attribute('dividerInset', props.dividerInset, 'none'), 'aria-label="Project areas"'],
      listItems.map(item => markup('ListItem', [], item)).join('\n')));
  },
};

function LoadingPreview({ config }) {
  return h(Loading, { size: config.size },
    config.presentation === 'custom'
      ? h(LoadingCustom, { 'aria-hidden': true }, h('svg', { width: 32, height: 32, viewBox: '0 0 32 32' },
        h('circle', { cx: 16, cy: 16, r: 12, fill: 'none', stroke: 'currentColor', strokeWidth: 2 })))
      : h(LoadingIndicator, { variant: config.variant }));
}
export const loadingPlayground = {
  studio: true,
  sections: [{"label":"Appearance","keys":["presentation","size","variant"]}],
  fields: [choice('presentation', 'Presentation', 'indicator', ['indicator', 'custom']),
    {...choice('size', 'Size', 'md', ['sm', 'md', 'lg']), available: c => c.presentation === 'indicator'},
    {...choice('variant', 'Indicator', 'spinner', ['spinner', 'dots', 'bars', 'pulse']), available: c => c.presentation === 'indicator'}],
  presets: [{"label":"Dots","values":{"variant":"dots"}},{"label":"Custom artwork","values":{"presentation":"custom"}}],
  Preview: LoadingPreview,
  source(config) {
    const part = config.presentation === 'custom' ? 'LoadingCustom' : 'LoadingIndicator';
    const body = config.presentation === 'custom'
      ? markup(part, ['aria-hidden={true}'], '<svg width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="none" stroke="currentColor" strokeWidth={2} /></svg>')
      : markup(part, [attribute('variant', config.variant, 'spinner')]);
    return snippet([importLine('Loading, ' + part, 'loading')], markup('Loading', [attribute('size', config.size, 'md')], body));
  },
};

function skeletonStyle(config) {
  return { inlineSize: config.width + 'px', blockSize: config.shape === 'circle' ? config.width + 'px' : config.height + 'px',
    ...(config.radius === 0 && config.shape === 'circle' ? {} : config.radius === 0 ? {} : { borderRadius: config.radius + 'px' }) };
}
export const skeletonPlayground = {
  studio: true,
  sections: [{"label":"Appearance","keys":["shape","animation"]},{"label":"Geometry","keys":["width","height","radius"]}],
  fields: [choice('shape', 'Shape', 'line', ['line', 'block', 'circle']),
    choice('animation', 'Animation', 'wave', ['wave', 'pulse', 'none']),
    {kind: 'number', key: 'width', label: 'Width (px)', default: 160, min: 8, max: 240, step: 1},
    {kind: 'number', key: 'height', label: 'Height (px)', default: 12, min: 4, max: 160, step: 1, available: c => c.shape !== 'circle'},
    {kind: 'number', key: 'radius', label: 'Custom radius (px; 0 uses shape default)', default: 0, min: 0, max: 80, step: 1, available: c => c.shape !== 'circle'}],
  presets: [{"label":"Avatar placeholder","values":{"shape":"circle","width":48}},{"label":"Static block","values":{"shape":"block","animation":"none","height":80}}, { label: 'Text line', values: { shape: 'line', width: 160, height: 12 } },
    { label: 'Media block', values: { shape: 'block', width: 200, height: 112 } },
    { label: 'Avatar', values: { shape: 'circle', width: 40 } }],
  Preview: ({ config }) => h(Skeleton, { shape: config.shape, animation: config.animation, style: skeletonStyle(config) }),
  source(config) {
    return snippet([importLine('Skeleton', 'skeleton')], markup('Skeleton', [
      attribute('shape', config.shape, 'line'), attribute('animation', config.animation, 'wave'),
      'style={' + JSON.stringify(skeletonStyle(config)) + '}']));
  },
};

export const progressPlayground = {
  studio: true,
  sections: [{"label":"Appearance","keys":["thickness","label"]},{"label":"State","keys":["value","indeterminate"]}],
  fields: [bool('indeterminate', 'Indeterminate'),
    {kind: 'number', key: 'value', label: 'Progress', default: 48, min: 0, max: 100, step: 1, available: c => !c.indeterminate},
    {kind: 'number', key: 'thickness', label: 'Thickness (px)', default: 12, min: 2, max: 32, step: 1},
    text('label', 'Accessible name', 'Uploading file')],
  presets: [{ label: 'Completed', values: { value: 100 } }, { label: 'Indeterminate', values: { indeterminate: true } }],
  Preview: ({ config }) => h(Progress, { 'aria-label': config.label || 'Uploading file',
    value: config.indeterminate ? undefined : config.value, max: 100, style: { blockSize: config.thickness + 'px' } }),
  source(config) {
    return snippet([importLine('Progress', 'progress')], markup('Progress', [
      attribute('aria-label', config.label || 'Uploading file'), config.indeterminate ? '' : attribute('value', config.value),
      'max={100}', 'style={{ blockSize: "' + config.thickness + 'px" }}']));
  },
};

function BackdropPreview({ config }) {
  return h(Flow, { gap: 'sm', style: { inlineSize: 'min(100%, 24rem)' } },
    h('div', { style: { position: 'relative', isolation: 'isolate', padding: tokens.space.md,
      border: '1px solid ' + colors.borderRequired, borderRadius: tokens.radius.surface } },
      h(Text, { as: 'p' }, 'Account summary'),
      h(Button, { type: 'button', variant: 'secondary' }, 'View statement'),
      h(Backdrop, { hidden: config.hidden, style: { opacity: config.opacity } })),
    h(Text, { as: 'p', variant: 'body-sm' }, 'The scrim is visual-only; the underlying action is not disabled.'));
}
export const backdropPlayground = {
  studio: true,
  sections: [{"label":"Appearance","keys":["opacity","hidden"]}],
  fields: [bool('hidden', 'Hidden'), {kind: 'number', key: 'opacity', label: 'Opacity', min: 0, max: 1, step: 0.1, default: 1}],
  presets: [{"label":"Transparent scrim","values":{"opacity":0.5}},{"label":"Hidden","values":{"hidden":true}}],
  Preview: BackdropPreview,
  source(config) {
    // A positioned containing block is necessary to demonstrate the local scrim.
    return snippet([importLine('Backdrop', 'backdrop'), importLine('Button', 'button')],
      markup('div', ['style={{ position: "relative", isolation: "isolate" }}'],
        '<Button type="button" variant="secondary">View statement</Button>\n' +
        markup('Backdrop', [flag('hidden', config.hidden), config.opacity !== 1 ? 'style={{ opacity: ' + config.opacity + ' }}' : ''])));
  },
};

const severities = ['informational', 'success', 'warning', 'error', 'critical'];
function StatusIndicatorPreview({ config }) {
  return h(StatusIndicator, { severity: config.severity === 'neutral' ? undefined : config.severity }, label(config, 'Connected'));
}
export const statusIndicatorPlayground = {
  studio: true,
  sections: [{"label":"Content","keys":["label"]},{"label":"Appearance","keys":["severity"]}],
  fields: [text('label', 'Label', 'Connected'), choice('severity', 'Severity', 'success', ['neutral', ...severities])],
  presets: [{"label":"Critical status","values":{"severity":"critical","label":"Unavailable"}},{"label":"Connected","values":{"severity":"success","label":"Connected"}}],
  Preview: StatusIndicatorPreview,
  source(config) {
    return snippet([importLine('StatusIndicator', 'status-indicator')],
      markup('StatusIndicator', [attribute('severity', config.severity, 'neutral')], content(label(config, 'Connected'))));
  },
};
function AlertPreview({ config, report }) {
  const [visible, setVisible] = useState(true);
  const restore = useRef(null);
  return h(Flow, { gap: 'sm', style: { inlineSize: '100%' } },
    config.dismissible ? h(Button, { ref: restore, type: 'button', variant: 'secondary', onClick: () => setVisible(true) }, 'Restore message') : null,
    visible || !config.dismissible ? h(Alert, { severity: config.severity, variant: config.variant, announcement: config.announcement,
      heading: config.heading || undefined,
      dismiss: config.dismissible ? { label: 'Dismiss feedback', onDismiss: () => { setVisible(false); restore.current?.focus(); report?.('onDismiss'); } } : undefined },
      config.message || 'Your changes remain available.') : null);
}
export const alertPlayground = {
  studio: true,
  sections: [{"label":"Appearance","keys":["severity","variant"]},{"label":"Content","keys":["heading","message"]},{"label":"Behavior","keys":["announcement","dismissible"]}],
  fields: [text('heading', 'Heading', 'Connection interrupted'), text('message', 'Message', 'Your changes remain available.'),
    choice('severity', 'Severity', 'warning', severities), choice('variant', 'Variant', 'subtle', ['subtle', 'outlined']),
    choice('announcement', 'Announcement', 'none', ['none', 'polite', 'assertive']), bool('dismissible', 'Dismissible')],
  presets: [{"label":"Dismissible warning","values":{"dismissible":true}},{"label":"Critical announcement","values":{"severity":"critical","announcement":"assertive","variant":"outlined"}}],
  Preview: AlertPreview,
  source(config) {
    const jsx = markup('Alert', [attribute('severity', config.severity, 'informational'), attribute('variant', config.variant, 'subtle'),
      attribute('announcement', config.announcement, 'none'), config.heading ? attribute('heading', config.heading) : '',
      config.dismissible ? 'dismiss={{ label: "Dismiss feedback", onDismiss }}' : ''], content(config.message || 'Your changes remain available.'));
    return snippet([importLine('Alert', 'alert')], jsx, config.dismissible ? { signature: '{ onDismiss }: { onDismiss: () => void }' } : {});
  },
};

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
function modalAdapter(id) {
  const required = id === 'alert-dialog';
  const edge = id === 'drawer';
  const [Root, Header, Body, Footer, Title, Description, Close, Action] = modalParts[id];
  const [rootName, headerName, bodyName, footerName, titleName, descriptionName, closeName, actionName] = modalNames[id];
  function Preview({ config, report }) {
    const [open, setOpen] = useState(false);
    const descriptionId = useId();
    const props = { open, onOpenChange: next => { setOpen(next); report?.('onOpenChange', { open: next }); }, descriptionId,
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
    sections: [ { label: 'Content', keys: ['title','message'] }, { label: 'Composition', keys: ['header','footer','dividers','longContent'] }, { label: 'Behavior', keys: [...(!required ? ['backdropDismiss'] : []), ...(edge ? ['placement'] : [])] } ],
    presets: [{ label: 'Scrollable details', values: { longContent: true, dividers: true } }, { label: 'Minimal composition', values: { header: false, footer: false } }, ...(edge ? [{ label: 'Bottom drawer', values: { placement: 'bottom' } }] : [])],
    fields: [text('title', 'Title', required ? 'Review this decision' : 'Details'),
      text('message', 'Description', 'Review this information before continuing.'),
      { ...bool('header', 'Header'), default: true }, { ...bool('footer', 'Footer'), default: true },
      bool('dividers', 'Section dividers'), bool('longContent', 'Long content'),
      ...(!required ? [bool('backdropDismiss', 'Backdrop dismissal')] : []),
      ...(edge ? [choice('placement', 'Placement', 'end', ['start', 'end', 'top', 'bottom'])] : [])],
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
export const dialogPlayground = modalAdapter('dialog');
export const alertDialogPlayground = modalAdapter('alert-dialog');
export const drawerPlayground = modalAdapter('drawer');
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
  studio: true,
  sections: [{"label":"Content","keys":["title","message"]},{"label":"Behavior","keys":["persistent","duration"]}],
  fields:[text('title','Title','Saved'),text('message','Message','Preferences are up to date.'),bool('persistent','Persistent'),
    {kind:'number',key:'duration',label:'Duration (ms)',default:5000,min:1000,max:15000,step:500,available:c=>!c.persistent}],
  presets: [{"label":"Persistent notification","values":{"persistent":true}},{"label":"Short notification","values":{"duration":1500}}],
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

const fieldModes = ['text', 'email', 'url', 'tel', 'search', 'password', 'number'];
function nativeFieldAdapter(multiline) {
  const name = multiline ? 'Textarea' : 'Input';
  const Component = multiline ? Textarea : Input;
  const fieldProps = config => ({
    placeholder: config.placeholder, disabled: config.disabled, readOnly: config.readOnly, required: config.required,
    defaultValue: config.initial, 'aria-invalid': config.invalid || undefined,
    variant: config.variant, fieldSize: config.fieldSize === 'inherit' ? undefined : config.fieldSize,
    fullWidth: config.fullWidth, textAlign: config.textAlign,
    ...(multiline ? { rows: config.autosize ? undefined : Number(config.rows), autosize: config.autosize, resize: config.resize === 'native' ? undefined : config.resize,
      minRows: config.autosize ? Number(config.minRows) : undefined, maxRows: config.autosize ? Number(config.maxRows) : undefined } : { type: config.type }),
  });
  return {
    studio: true,
    sections: [{ label: 'Appearance', keys: ['variant','fieldSize','textAlign','fullWidth'] }, { label: 'Content', keys: ['label','placeholder','initial'] }, { label: 'Editing', keys: multiline ? ['rows','autosize','minRows','maxRows','resize'] : ['type'] }, { label: 'State', keys: ['disabled','readOnly','required','invalid'] }],
    presets: multiline ? [{ label: 'Auto-expanding notes', values: { autosize: true, fullWidth: true } }, { label: 'Unstyled textarea', values: { variant: 'unstyled' } }] : [{ label: 'Email address', values: { type: 'email', fullWidth: true } }, { label: 'Password', values: { type: 'password', label: 'Password', placeholder: '' } }],
    fields: [text('label', 'Label', multiline ? 'Notes' : 'Email address'),
      text('placeholder', 'Placeholder', multiline ? 'Add a note' : 'name@example.com'),
      text('initial', 'Initial value', ''), ...(multiline ? [choice('rows', 'Rows', '3', ['2','3','5'])] : [choice('type', 'Type', 'text', fieldModes)]),
      choice('variant', 'Appearance', 'outlined', ['outlined', 'filled', 'underlined', 'unstyled']),
      choice('fieldSize', 'Field size', 'inherit', ['inherit', 'sm', 'md', 'lg']),
      choice('textAlign', 'Text alignment', 'start', ['start', 'center', 'end']), bool('fullWidth', 'Full width'),
      ...(multiline ? [bool('autosize', 'Autosize'), choice('minRows', 'Minimum rows', '2', ['1','2','3']), choice('maxRows', 'Maximum rows', '8', ['4','6','8']), choice('resize', 'Resize', 'native', ['native','none','vertical','horizontal','both'])] : []),
      bool('disabled', 'Disabled'), bool('readOnly', 'Read-only'), bool('required', 'Required'), bool('invalid', 'Invalid')],
    Preview({ config, report }) {
      const id = useId();
      const control = h(Component, { ...fieldProps(config), id, key: JSON.stringify([config.type, config.initial]), onChange: event => report?.('onChange', { length: event.currentTarget.value.length }) });
      return h(Flow, { gap: 'xs', style: { maxInlineSize: '100%', inlineSize: config.fullWidth ? '100%' : undefined } },
        h('label', { htmlFor: id }, h(Text, { variant: 'label-md' }, label(config, name))),
        !multiline && !config.fullWidth ? measurementSpecimen(control) : control);
    },
    source(config) {
      const control = markup(name, ['id="field"', attribute('placeholder', config.placeholder, ''), attribute('defaultValue', config.initial, ''),
        multiline ? (config.autosize ? '' : 'rows={' + Number(config.rows) + '}') : attribute('type', config.type, 'text'),
        attribute('variant', config.variant, 'outlined'), attribute('fieldSize', config.fieldSize, 'inherit'), attribute('textAlign', config.textAlign, 'start'), flag('fullWidth', config.fullWidth),
        multiline ? flag('autosize', config.autosize) : '', multiline && config.autosize ? 'minRows={' + Number(config.minRows) + '}' : '', multiline && config.autosize ? 'maxRows={' + Number(config.maxRows) + '}' : '', multiline ? attribute('resize', config.resize, 'native') : '',
        flag('disabled', config.disabled), flag('readOnly', config.readOnly), flag('required', config.required),
        config.invalid ? 'aria-invalid="true"' : '']);
      return snippet([importLine(name, name.toLowerCase()), importLine('Text', 'text')],
        '<>\n  <label htmlFor="field"><Text variant="label-md">' + content(label(config, name)) + '</Text></label>\n' + indent(control, 2) + '\n</>');
    },
  };
}
export const inputPlayground = { ...nativeFieldAdapter(false), measurementZoom:'2', measurementControls: () => ['variant','fieldSize'] };
export const textareaPlayground = { ...nativeFieldAdapter(true), measurementControls: () => ['variant','fieldSize'] };
function textFieldProps(config) {
  return {
    label: label(config, 'Text field'), placeholder: config.placeholder, description: config.description || undefined,
    error: config.error || undefined, variant: config.variant, labelPlacement: config.labelPlacement,
    fieldSize: config.fieldSize === 'inherit' ? undefined : config.fieldSize, fullWidth: config.fullWidth,
    textAlign: config.textAlign, disabled: config.disabled, readOnly: config.readOnly, required: config.required,
    prefix: config.prefix || undefined, suffix: config.suffix || undefined,
    status: config.status === 'none' ? undefined : config.status,
    ...(config.autosize ? { autosize: true, minRows: Number(config.minRows), maxRows: Number(config.maxRows), resize: config.resize === 'native' ? undefined : config.resize }
      : config.multiline ? { multiline: true, rows: Number(config.rows), resize: config.resize === 'native' ? undefined : config.resize } : { type: config.type }),
    ...(config.leadingIcon ? { leading: h(Icon, { icon: userIcon }) } : {}),
  };
}
export const textFieldPlayground = {
  studio: true,
  measurementControls: () => ['variant','fieldSize'],
  sections: [
    { label: 'Appearance', keys: ['variant','labelPlacement','fieldSize','textAlign','fullWidth'] },
    { label: 'Content', keys: ['label','placeholder','description','prefix','suffix','leadingIcon'] },
    { label: 'Editing', keys: ['type','multiline','autosize','rows','minRows','maxRows','resize'] },
    { label: 'State', keys: ['status','error','required','disabled','readOnly'] },
  ],
  fields: [
    text('label', 'Label', 'Display name'), text('placeholder', 'Placeholder', ''),
    text('description', 'Helper text', 'Shown to your teammates.'), text('error', 'Error message', ''),
    choice('variant', 'Variant', 'outlined', ['outlined', 'filled', 'underlined']),
    choice('labelPlacement', 'Label placement', 'floating', ['outside', 'floating']),
    choice('fieldSize', 'Field size', 'inherit', ['inherit', 'sm', 'md', 'lg']),
    { ...choice('type', 'Type', 'text', fieldModes), available: c => !c.multiline && !c.autosize, hideWhenUnavailable: true }, choice('textAlign', 'Text alignment', 'start', ['start', 'center', 'end']),
    choice('status', 'Feedback', 'none', ['none', 'warning', 'success']),
    text('prefix', 'Prefix', ''), text('suffix', 'Suffix', ''),
    bool('leadingIcon', 'Leading icon'), bool('fullWidth', 'Full width'),
    bool('multiline', 'Multiline'), bool('autosize', 'Autosize'),
    { ...choice('rows', 'Rows', '3', ['1','2','3','5']), available: c => c.multiline && !c.autosize, hideWhenUnavailable: true }, { ...choice('minRows', 'Minimum rows', '1', ['1','2','3']), available: c => c.autosize, hideWhenUnavailable: true },
    { ...choice('maxRows', 'Maximum rows', '6', ['4','6','8']), available: c => c.autosize, hideWhenUnavailable: true }, { ...choice('resize', 'Resize', 'native', ['native','none','vertical','horizontal','both']), available: c => c.multiline || c.autosize, hideWhenUnavailable: true },
    bool('required', 'Required'),
    bool('disabled', 'Disabled'), bool('readOnly', 'Read-only'),
  ],
  presets: [
    { label: 'Auto-expanding message', values: { label: 'Message', autosize: true, multiline: false, minRows: '1', maxRows: '6', fullWidth: true, labelPlacement: 'outside' } },
    { label: 'Underlined', values: { variant: 'underlined', labelPlacement: 'floating' } },
    { label: 'Password', values: { type: 'password', label: 'Password', description: 'Enter a password.', required: true } },
    { label: 'With icon', values: { leadingIcon: true, label: 'Account name', placeholder: 'Your name' } },
    { label: 'Amount', values: { label: 'Amount in USD', prefix: '$', textAlign: 'end', description: 'Enter a decimal amount.' } },
    { label: 'Invalid', values: { error: 'Choose a different display name.', variant: 'filled' } },
  ],
  Preview({ config, report }) {
    const [value, setValue] = useState('');
    return h(TextField, { ...textFieldProps(config), value, onChange: event => {
      const next = event.currentTarget.value;
      setValue(next);
      // Do not copy any input content into the inspector, especially passwords.
      report?.('onChange', { length: next.length });
    }, onFocus: () => report?.('onFocus'), onBlur: () => report?.('onBlur') });
  },
  source(config) {
    const p = textFieldProps(config);
    return snippet([importLine('TextField', 'text-field'), ...(config.leadingIcon ? iconImports('userIcon', 'user') : [])],
      markup('TextField', [attribute('label', p.label, ''), attribute('placeholder', config.placeholder, ''),
        attribute('description', config.description, ''), attribute('error', config.error, ''),
        attribute('variant', config.variant, 'outlined'), attribute('labelPlacement', config.labelPlacement, 'outside'), attribute('fieldSize', config.fieldSize, 'inherit'),
        config.autosize ? 'autosize' : config.multiline ? 'multiline' : attribute('type', config.type, 'text'),
        config.multiline && !config.autosize ? 'rows={' + Number(config.rows) + '}' : '',
        config.autosize ? 'minRows={' + Number(config.minRows) + '}' : '', config.autosize ? 'maxRows={' + Number(config.maxRows) + '}' : '',
        config.multiline || config.autosize ? attribute('resize', config.resize, 'native') : '', attribute('textAlign', config.textAlign, 'start'),
        attribute('status', config.status, 'none'), attribute('prefix', config.prefix, ''), attribute('suffix', config.suffix, ''),
        config.leadingIcon ? 'leading={<Icon icon={userIcon} />}' : '',
        flag('fullWidth', config.fullWidth), flag('required', config.required), flag('disabled', config.disabled), flag('readOnly', config.readOnly)]));
  },
};

function sliderValues(config) {
  const min = config.min;
  const max = Math.max(min + 1, config.max);
  const step = config.step === 'any' ? 'any' : Number(config.step);
  const raw = Math.min(max, Math.max(min, config.value));
  const value = step === 'any' ? raw : Math.min(min + Math.floor((max - min) / step) * step,
    min + Math.round((raw - min) / step) * step);
  return { min, max, step, value };
}
function sliderMarks(config, values) {
  if (config.marks === 'ticks') return true;
  if (config.marks === 'labels') return [values.min, (values.min + values.max) / 2, values.max]
    .map(value => ({ value, label: String(value) }));
  return false;
}
function sliderTooltip(config) {
  if (config.tooltipDisplay === 'off') return false;
  return {
    display: config.tooltipDisplay,
    placement: config.tooltipPlacement === 'auto' ? undefined : config.tooltipPlacement,
    size: config.tooltipSize,
    arrow: config.tooltipArrow,
    format: config.percent ? value => value + '%' : undefined,
  };
}
function SliderPreview({ config, update }) {
  const values = sliderValues(config);
  const name = label(config, 'Volume');
  const id = useId();
  const control = h(Slider, { ...values, id, size: config.size, orientation: config.orientation,
    disabled: config.disabled, 'aria-invalid': config.invalid || undefined,
    'aria-describedby': config.invalid ? id + '-error' : undefined,
    marks: sliderMarks(config, values), tooltip: sliderTooltip(config),
    onChange: event => update('value', event.currentTarget.valueAsNumber) });
  return h(Flow, { gap: 'sm', className: 'vf-docs-slider-preview' },
    h('label', { htmlFor: id }, h(Text, null, name)),
    control,
    config.invalid ? h(Text, { id: id + '-error', as: 'p', variant: 'body-sm', tone: 'danger' }, 'Choose a permitted value.') : null);
}
export const sliderPlayground = {
  studio: true,
  sections: [{"label":"Appearance","keys":["size","orientation","marks","label"]},{"label":"Range","keys":["min","max","value","step"]},{"label":"Tooltip","keys":["tooltipDisplay","tooltipPlacement","tooltipSize","tooltipArrow","percent"]},{"label":"Behavior","keys":["controlled","disabled","invalid"]}],
  fields: [text('label', 'Label', 'Volume'),
    choice('size', 'Size', 'md', ['sm', 'md', 'lg']),
    choice('orientation', 'Orientation', 'horizontal', ['horizontal', 'vertical']),
    { kind: 'number', key: 'min', label: 'Minimum', default: 0, min: -100, max: 100 },
    { kind: 'number', key: 'max', label: 'Maximum', default: 100, min: -99, max: 200 },
    { kind: 'number', key: 'value', label: 'Value', default: 50, min: -100, max: 200 },
    choice('step', 'Step', '1', ['any', '1', '5', '25']),
    choice('marks', 'Marks', 'none', ['none', 'ticks', 'labels']),
    choice('tooltipDisplay', 'Value tooltip', 'off', ['off', 'auto', 'always']),
    choice('tooltipPlacement', 'Tooltip placement', 'auto', ['auto', 'top', 'top-start', 'top-end', 'bottom', 'bottom-start', 'bottom-end', 'left', 'left-start', 'left-end', 'right', 'right-start', 'right-end']),
    choice('tooltipSize', 'Tooltip size', 'sm', ['sm', 'md', 'lg']),
    bool('tooltipArrow', 'Tooltip arrow'), bool('percent', 'Percent format'), bool('controlled', 'Controlled usage'),
    bool('disabled', 'Disabled'), bool('invalid', 'Invalid')],
  presets: [{"label":"Continuous percentage","values":{"step":"any","tooltipDisplay":"always","percent":true}}, { label: 'Stepped with labels', values: { step: '25', marks: 'labels', tooltipDisplay: 'always', tooltipArrow: true } },
    { label: 'Vertical volume', values: { orientation: 'vertical', tooltipDisplay: 'auto', tooltipArrow: true, percent: true } },
    { label: 'Simple tooltip', values: { tooltipDisplay: 'auto' } }],
  Preview: SliderPreview,
  source(config) {
    const { min, max, step, value } = sliderValues(config);
    const imports = [importLine('Slider', 'slider')];
    const name = label(config, 'Volume');
    const tooltipOptions = [];
    if (config.tooltipDisplay === 'always') tooltipOptions.push("display: 'always'");
    if (config.tooltipPlacement && config.tooltipPlacement !== 'auto') tooltipOptions.push('placement: ' + JSON.stringify(config.tooltipPlacement));
    if (config.tooltipSize && config.tooltipSize !== 'sm') tooltipOptions.push('size: ' + JSON.stringify(config.tooltipSize));
    if (config.tooltipArrow) tooltipOptions.push('arrow: true');
    if (config.percent) tooltipOptions.push('format: value => value + "%"');
    const tooltipProp = !config.tooltipDisplay || config.tooltipDisplay === 'off' ? '' :
      tooltipOptions.length ? 'tooltip={{ ' + tooltipOptions.join(', ') + ' }}' : 'tooltip';
    const props = [
      attribute('aria-label', name), config.controlled ? 'value={value}' : 'defaultValue={' + value + '}',
      config.controlled ? 'onChange={event => setValue(event.currentTarget.valueAsNumber)}' : '',
      min === 0 ? '' : 'min={' + min + '}', max === 100 ? '' : 'max={' + max + '}',
      step === 1 ? '' : step === 'any' ? 'step="any"' : 'step={' + step + '}',
      attribute('size', config.size, 'md'), attribute('orientation', config.orientation, 'horizontal'),
      config.marks === 'ticks' ? 'marks' : config.marks === 'labels' ? 'marks={' + JSON.stringify(sliderMarks(config, { min, max })) + '}' : '',
      tooltipProp, flag('disabled', config.disabled), config.invalid ? 'aria-invalid="true"' : '',
    ];
    const control = markup('Slider', props);
    const setup = config.controlled ? ['const [value, setValue] = useState(' + value + ');'] : [];
    if (config.controlled) imports.push("import { useState } from 'react';");
    return snippet(imports, control, { setup });
  },
};

const tooltipBrand = { background: '#1e3a8a', foreground: '#fff', radius: '8px', font: '400 14px/1.5 sans-serif', maxWidth: '14rem', offset: '6px', arrowSize: '6px' };
function TooltipPreview({ config }) {
  const help = h(TooltipRoot, { placement: config.placement, openDelay: Number(config.openDelay), closeDelay: Number(config.closeDelay) },
    h(TooltipTrigger, null, h(Button, { type: 'button', variant: 'ghost', size: 'sm', iconOnly: true, 'aria-label': 'About this setting' }, h(Icon, { icon: infoIcon, size: 'sm' }))),
    h(TooltipContent, { size: config.size, arrow: config.arrow }, label(config, 'Changes apply to future sessions.')));
  return config.customTheme ? h(ThemeScope, { tokens: { tooltip: tooltipBrand } }, help) : help;
}
export const tooltipPlayground = {
  studio: true,
  sections: [{"label":"Content","keys":["label"]},{"label":"Appearance","keys":["placement","size","arrow","customTheme"]},{"label":"Timing","keys":["openDelay","closeDelay"]}],
  fields: [text('label', 'Description', 'Changes apply to future sessions.'),
    choice('placement', 'Placement', 'right', ['top', 'right', 'bottom', 'left', 'top-start', 'top-end', 'bottom-start', 'bottom-end', 'left-start', 'left-end', 'right-start', 'right-end']),
    choice('size', 'Size', 'md', ['sm', 'md', 'lg']), bool('arrow', 'Arrow'),
    choice('openDelay', 'Open delay (ms)', '400', ['0', '200', '400', '800']),
    choice('closeDelay', 'Close delay (ms)', '100', ['100', '200', '400']),
    bool('customTheme', 'Custom theme')],
  presets: [{"label":"Arrow above","values":{"placement":"top","arrow":true}},{"label":"Immediate help","values":{"openDelay":"0"}}, { label: 'Compact help', values: { placement: 'right', openDelay: '200' } },
    { label: 'Long description', values: { placement: 'bottom', label: 'Changes apply to future sessions. Existing sessions retain their current settings.' } },
    { label: 'With arrow', values: { placement: 'top', arrow: true, openDelay: '0' } },
    { label: 'Brand tokens', values: { placement: 'right', openDelay: '0', customTheme: true, arrow: true } }],
  Preview: TooltipPreview,
  source(config) {
    const imports = [importLine('TooltipRoot, TooltipTrigger, TooltipContent', 'tooltip'), importLine('Button', 'button'), ...iconImports('infoIcon', 'info')];
    const help = markup('TooltipRoot', [attribute('placement', config.placement, 'top'),
        Number(config.openDelay) === 400 ? '' : 'openDelay={' + Number(config.openDelay) + '}',
        Number(config.closeDelay) === 100 ? '' : 'closeDelay={' + Number(config.closeDelay) + '}'],
      markup('TooltipTrigger', [], markup('Button', ['type="button"', 'variant="ghost"', 'size="sm"', 'iconOnly', 'aria-label="About this setting"'], '<Icon icon={infoIcon} size="sm" />')) + '\n' +
      markup('TooltipContent', [attribute('size', config.size, 'md'), flag('arrow', config.arrow)], content(label(config, 'Changes apply to future sessions.'))));
    if (!config.customTheme) return snippet(imports, help);
    imports.push("import { ThemeScope } from '@vyrnforge/react';");
    return snippet(imports, markup('ThemeScope', ['tokens={{ tooltip: ' + JSON.stringify(tooltipBrand) + ' }}'], help));
  },
};

function numericInitial(value) {
  return value.trim() !== '' && Number.isFinite(Number(value)) ? Number(value) : null;
}
function NumberFieldPreview({ config, report }) {
    const [value, setValue] = useState(() => numericInitial(config.initial));
    const name = label(config, 'Quantity');
    const custom = ['stacked', 'horizontal'].includes(config.stepControls);
    return h(NumberField, {
      label: name, ...(config.controlled ? { value, onValueChange: next => { setValue(next); report?.('onValueChange', { hasValue: next !== null }); } } : { defaultValue: numericInitial(config.initial), onValueChange: next => report?.('onValueChange', { hasValue: next !== null }) }),
      min: numericInitial(config.min) ?? undefined, max: numericInitial(config.max) ?? undefined,
      step: config.step === 'any' ? 'any' : Number(config.step), stepControls: config.stepControls,
      ...(custom ? { incrementLabel: 'Increase ' + name, decrementLabel: 'Decrease ' + name } : {}),
      variant: config.variant, labelPlacement: config.labelPlacement, textAlign: config.textAlign,
      fieldSize: config.fieldSize === 'inherit' ? undefined : config.fieldSize,
      placeholder: config.placeholder, description: config.description || undefined, error: config.error || undefined,
      prefix: config.prefix || undefined, suffix: config.suffix || undefined,
      fullWidth: config.fullWidth, required: config.required, disabled: config.disabled, readOnly: config.readOnly,
      dir: config.rtl ? 'rtl' : undefined,
    });
}

export const numberFieldPlayground = {
  studio: true,
  measurementControls: () => ['variant','fieldSize'],
  sections: [{"label":"Appearance","keys":["variant","labelPlacement","fieldSize","textAlign","fullWidth","rtl"]},{"label":"Content","keys":["label","placeholder","description","prefix","suffix"]},{"label":"Number","keys":["initial","min","max","step","stepControls","controlled"]},{"label":"State","keys":["error","required","disabled","readOnly"]}],
  fields: [
    text('label', 'Label', 'Quantity'), text('initial', 'Initial value', '1'),
    text('placeholder', 'Placeholder', ''), text('description', 'Helper text', ''),
    text('error', 'Error message', ''), text('min', 'Minimum', '0'), text('max', 'Maximum', '100'),
    choice('step', 'Step', '1', ['1', '0.1', '0.01', 'any']),
    choice('stepControls', 'Step controls', 'native', ['native', 'stacked', 'horizontal', 'none']),
    choice('variant', 'Variant', 'outlined', ['outlined', 'filled', 'underlined']),
    choice('labelPlacement', 'Label placement', 'outside', ['outside', 'floating']),
    choice('fieldSize', 'Field size', 'inherit', ['inherit', 'sm', 'md', 'lg']),
    choice('textAlign', 'Text alignment', 'start', ['start', 'center', 'end']),
    text('prefix', 'Prefix', ''), text('suffix', 'Suffix', ''),
    bool('fullWidth', 'Full width'), bool('required', 'Required'), bool('controlled', 'Controlled usage'),
    bool('disabled', 'Disabled'), bool('readOnly', 'Read-only'), bool('rtl', 'Right to left'),
  ],
  presets: [
    { label: 'Quantity', values: { stepControls: 'horizontal', initial: '1' } },
    { label: 'Decimal temperature', values: { label: 'Temperature', initial: '-2.5', min: '-20', max: '40', step: '0.1', suffix: '°C', stepControls: 'stacked', variant: 'filled' } },
    { label: 'Empty amount', values: { label: 'Amount in USD', initial: '', min: '0', max: '', step: '0.01', prefix: '$', stepControls: 'none', textAlign: 'end', labelPlacement: 'floating' } },
  ],
  Preview({ config, report }) {
    return h(NumberFieldPreview, { config, key: JSON.stringify([config.initial, config.controlled]), report });
  },
  source(config) {
    const name = label(config, 'Quantity');
    const custom = ['stacked', 'horizontal'].includes(config.stepControls);
    const numericProp = (key, value) => numericInitial(value) === null ? '' : key + '={' + numericInitial(value) + '}';
    return snippet([...(config.controlled ? ["import { useState } from 'react';"] : []), importLine('NumberField', 'number-field')], markup('NumberField', [
      attribute('label', name), config.controlled ? 'value={value}' : numericProp('defaultValue', config.initial), config.controlled ? 'onValueChange={setValue}' : '', numericProp('min', config.min), numericProp('max', config.max),
      config.step === 'any' ? 'step="any"' : config.step === '1' ? '' : 'step={' + Number(config.step) + '}',
      attribute('stepControls', config.stepControls, 'native'),
      custom ? attribute('incrementLabel', 'Increase ' + name) : '', custom ? attribute('decrementLabel', 'Decrease ' + name) : '',
      attribute('variant', config.variant, 'outlined'), attribute('labelPlacement', config.labelPlacement, 'outside'),
      attribute('fieldSize', config.fieldSize, 'inherit'), attribute('textAlign', config.textAlign, 'start'),
      attribute('placeholder', config.placeholder, ''), attribute('description', config.description, ''), attribute('error', config.error, ''),
      attribute('prefix', config.prefix, ''), attribute('suffix', config.suffix, ''),
      flag('fullWidth', config.fullWidth), flag('required', config.required), flag('disabled', config.disabled), flag('readOnly', config.readOnly),
      config.rtl ? 'dir="rtl"' : '',
    ]), config.controlled ? { setup: ['const [value, setValue] = useState<number | null>(' + JSON.stringify(numericInitial(config.initial)) + ');'] } : {});
  },
};

export const ratingPlayground = {
  studio: true,
  sections: [{"label":"Appearance","keys":["size","artwork","label"]},{"label":"Behavior","keys":["precision","max","value","clearable","controlled"]},{"label":"State","keys":["readOnly","disabled"]}],
  fields: [text('label', 'Label', 'Product quality'),
    choice('size', 'Size', 'md', ['sm', 'md', 'lg']),
    choice('precision', 'Precision', '1', ['1', '0.5']),
    choice('artwork', 'Artwork', 'star', ['star', 'heart']),
    { kind: 'number', key: 'max', label: 'Maximum', default: 5, min: 1, max: 10 },
    { kind: 'number', key: 'value', label: 'Value', default: 3, min: 0, max: 10, step: 0.5 },
    bool('readOnly', 'Read-only display'), bool('disabled', 'Disabled'),
    bool('clearable', 'Clearable'), bool('controlled', 'Controlled usage')],
  presets: [{"label":"Read-only hearts","values":{"artwork":"heart","readOnly":true}}, { label: 'Half stars', values: { precision: '0.5', value: 3.5 } },
    { label: 'Review score', values: { readOnly: true, value: 4.5 } }],
  Preview({ config, update }) {
    const value = Math.min(config.max, config.value);
    const name = label(config, 'Product quality');
    return h(Rating, { 'aria-label': config.readOnly ? name + ': ' + value + ' out of ' + config.max : name,
      size: config.size, max: config.max, precision: Number(config.precision), value, readOnly: config.readOnly,
      disabled: !config.readOnly && config.disabled, clearable: !config.readOnly && config.clearable,
      icon: config.artwork === 'heart' ? heartIcon : undefined, onValueChange: v => update('value', v) });
  },
  source(config) {
    const value = Math.min(config.max, config.value);
    const name = label(config, 'Product quality');
    const imports = [importLine('Rating', 'rating')];
    if (config.artwork === 'heart') imports.push("import { heartIcon } from '@vyrnforge/icons/heart';");
    const controlled = config.controlled && !config.readOnly;
    if (controlled) imports.push("import { useState } from 'react';");
    return snippet(imports, markup('Rating', [
      attribute('aria-label', config.readOnly ? name + ': ' + value + ' out of ' + config.max : name),
      config.readOnly ? 'value={' + value + '}' : controlled ? 'value={value}' : 'defaultValue={' + value + '}',
      controlled ? 'onValueChange={setValue}' : '', config.max !== 5 ? 'max={' + config.max + '}' : '',
      attribute('size', config.size, 'md'), config.precision === '0.5' && !config.readOnly ? 'precision={0.5}' : '',
      config.artwork === 'heart' ? 'icon={heartIcon}' : '',
      flag('readOnly', config.readOnly), flag('disabled', !config.readOnly && config.disabled),
      flag('clearable', !config.readOnly && config.clearable),
    ]), { setup: controlled ? ['const [value, setValue] = useState(' + value + ');'] : [] });
  },
};

const collectionOptions = [
  { value: 'id', label: 'Indonesia' },
  { value: 'sg', label: 'Singapore' },
  { value: 'my', label: 'Malaysia' },
];
const collectionFields = [
  text('label', 'Label', 'Country'),
  text('placeholder', 'Placeholder', 'Choose a country'),
  { kind: 'choice', key: 'initial', label: 'Initial value', default: '', options: [{ value: '', label: 'Unselected' }, ...collectionOptions.map(option => ({ value: option.value, label: option.label }))] },
  choice('fieldSize', 'Field size', 'inherit', ['inherit', 'sm', 'md', 'lg']),
  choice('variant', 'Variant', 'outlined', ['outlined', 'filled', 'underlined']),
  bool('fullWidth', 'Full width'), bool('required', 'Required'), bool('disabled', 'Disabled'),
  bool('invalid', 'Invalid'),
];
const selectionAppearance = config => ({
  fieldSize: config.fieldSize === 'inherit' ? undefined : config.fieldSize,
  variant: config.variant === 'outlined' ? undefined : config.variant,
  fullWidth: config.fullWidth, required: config.required, disabled: config.disabled,
  'aria-invalid': config.invalid || undefined,
});
const selectionAttributes = config => [
  attribute('fieldSize', config.fieldSize, 'inherit'), attribute('variant', config.variant, 'outlined'),
  flag('fullWidth', config.fullWidth), flag('required', config.required), flag('disabled', config.disabled),
  config.invalid ? 'aria-invalid={true}' : '',
  attribute('defaultValue', config.initial, ''),
];
export const nativeSelectPlayground = {
  studio: true,
  measurementControls: () => ['variant','fieldSize'],
  sections: [{"label":"Appearance","keys":["fieldSize","variant","fullWidth"]},{"label":"Content","keys":["label","placeholder","initial"]},{"label":"State","keys":["required","disabled","invalid"]}],
  fields: collectionFields,
  presets: [{"label":"Selected country","values":{"initial":"id"}},{"label":"Invalid field","values":{"invalid":true}}],
  Preview({ config }) {
    const id = useId();
    return h(Flow, { gap: 'xs' }, h('label', { htmlFor: id }, label(config, 'Country')),
      h(NativeSelect, { ...selectionAppearance(config), id, key: config.initial, defaultValue: config.initial },
        h('option', { value: '' }, config.placeholder),
        ...collectionOptions.map(option => h('option', { key: option.value, value: option.value }, option.label))));
  },
  source(config) {
    const children = [markup('option', ['value=""'], content(config.placeholder)),
      ...collectionOptions.map(option => markup('option', [attribute('value', option.value, '')], option.label))].join('\n');
    return snippet([importLine('NativeSelect', 'native-select')], '<>\n  <label htmlFor="country">' +
      content(label(config, 'Country')) + '</label>\n' + indent(markup('NativeSelect',
      ['id="country"', ...selectionAttributes(config), config.initial ? '' : 'defaultValue=""'], children), 2) + '\n</>');
  },
};
export const selectPlayground = {
  studio: true,
  measurementControls: () => ['variant','fieldSize'],
  sections: [{"label":"Appearance","keys":["fieldSize","variant","fullWidth","labelPlacement","leadingIcon"]},{"label":"Content","keys":["label","placeholder","initial","description","error"]},{"label":"Options","keys":["rich","grouped","clearable"]},{"label":"Popup","keys":["popupWidth","placement"]},{"label":"State","keys":["required","disabled","invalid","readOnly"]}],
  fields: [...collectionFields, choice('labelPlacement', 'Label placement', 'outside', ['outside', 'floating']), bool('clearable', 'Clearable'), bool('readOnly', 'Read-only'),
    bool('leadingIcon', 'Leading icon'), bool('rich', 'Rich options'), bool('grouped', 'Group options'),
    text('description', 'Helper text', ''), text('error', 'Error message', ''),
    choice('popupWidth', 'Popup width', 'trigger', ['trigger', 'content']),
    choice('placement', 'Placement', 'bottom-start', ['bottom-start', 'bottom-end', 'top-start', 'top-end'])],
  presets: [{"label":"Grouped rich options","values":{"grouped":true,"rich":true}},{"label":"Clearable selection","values":{"initial":"id","clearable":true,"labelPlacement":"floating"}}],
  Preview({ config }) {
    const rows = collectionOptions.map(option => config.rich ? { ...option, description: 'Region: ' + option.value.toUpperCase() } : option);
    const options = config.grouped ? [{ label: 'Southeast Asia', options: rows }] : rows;
    return h(Select, { ...selectionAppearance(config), key: config.initial, defaultValue: config.initial,
      label: label(config, 'Country'), placeholder: config.placeholder, options, labelPlacement: config.labelPlacement,
      description: config.description || undefined, error: config.error || undefined,
      popupWidth: config.popupWidth, placement: config.placement, readOnly: config.readOnly,
      ...(config.clearable ? { clearable: true, clearLabel: 'Clear country' } : {}),
      ...(config.leadingIcon ? { leading: h(Icon, { icon: userIcon }) } : {}) });
  },
  source(config) {
    const rows = collectionOptions.map(option => config.rich ? { ...option, description: 'Region: ' + option.value.toUpperCase() } : option);
    const options = config.grouped ? [{ label: 'Southeast Asia', options: rows }] : rows;
    return snippet([importLine('Select', 'select'), ...(config.leadingIcon ? iconImports('userIcon', 'user') : [])],
      markup('Select', [attribute('label', label(config, 'Country'), ''), attribute('placeholder', config.placeholder, ''),
        'options={' + JSON.stringify(options, null, 2) + '}', ...selectionAttributes(config),
        attribute('labelPlacement', config.labelPlacement, 'outside'), flag('readOnly', config.readOnly), flag('clearable', config.clearable),
        config.clearable ? 'clearLabel="Clear country"' : '', attribute('description', config.description, ''),
        attribute('error', config.error, ''), attribute('popupWidth', config.popupWidth, 'trigger'), attribute('placement', config.placement, 'bottom-start'),
        config.leadingIcon ? 'leading={<Icon icon={userIcon} />}' : '']));
  },
};

const extraAutocompleteOptions = [{ value: 'th', label: 'Thailand' }, { value: 'vn', label: 'Vietnam' }, { value: 'ph', label: 'Philippines' }];
function autocompleteOptions(config) {
  return collectionOptions.map(option => config.rich ? { ...option, description: 'Region: ' + option.value.toUpperCase() } : option);
}
function autocompleteInitial(config) {
  if (config.freeSolo) {
    const selected = config.initial ? { kind: 'option', value: config.initial } : null;
    return config.multiple ? selected ? [selected] : [] : selected;
  }
  return config.multiple ? config.initial ? [config.initial] : [] : config.initial;
}
function autocompleteTokens(config) {
  return {
    ...(config.valueFont !== 'inherit' ? { editor: { valueFont: config.valueFont + 'px/1.5 sans-serif' } } : {}),
    ...(config.labelFont !== 'inherit' ? { textField: { labelFont: '500 ' + config.labelFont + 'px/1.4 sans-serif' } } : {}),
  };
}
function autocompleteSlots(config) {
  return {
    ...(config.popupRadius !== 'inherit' ? { popup: { style: { borderRadius: config.popupRadius } } } : {}),
    ...(config.optionPadding !== 'inherit' ? { option: { style: { paddingBlock: config.optionPadding } } } : {}),
    ...(config.listGap !== 'inherit' ? { listbox: { style: { gap: config.listGap } } } : {}),
  };
}
function AutocompletePreview({ config, report }) {
  const [value, setValue] = useState(() => autocompleteInitial(config));
  const [added, setAdded] = useState([]);
  const [more, setMore] = useState(false);
  const [draft, setDraft] = useState(null);
  const options = [...(config.results === 'empty' ? [] : autocompleteOptions(config)), ...(more && config.paginate ? extraAutocompleteOptions : []), ...added];
  const approve = () => {
    const name = draft.trim();
    if (!name || options.some(option => option.label.toLowerCase() === name.toLowerCase())) return;
    const value = 'custom:' + name;
    setAdded(old => [...old, { value, label: name }]);
    const selected = config.freeSolo ? { kind: 'option', value } : value;
    setValue(old => config.multiple ? [...old, selected] : selected);
    setDraft(null);
    report?.('Create approved', { optionCount: options.length + 1 });
  };
  const field = h(Autocomplete, { ...selectionAppearance(config), value, onValueChange: next => {
    setValue(next); report?.('onValueChange', { selectedCount: Array.isArray(next) ? next.length : next ? 1 : 0 });
  }, onOpenChange: open => report?.('onOpenChange', { open }), onQueryChange: query => report?.('onQueryChange', { length: query.length }),
    label: label(config, 'Country'), placeholder: config.placeholder,
    options, multiple: config.multiple, freeSolo: config.freeSolo,
    labelPlacement: config.labelPlacement, description: config.description || undefined, error: config.error || undefined,
    readOnly: config.readOnly, autoHighlight: config.autoHighlight, minSearchLength: Number(config.minSearchLength),
    ...(config.multiple ? { removeLabel: label => 'Remove ' + label } : {}),
    ...(config.clearable ? { clearable: true, clearLabel: 'Clear selection' } : {}),
    ...(config.leadingIcon ? { leading: h(Icon, { icon: userIcon }) } : {}),
    ...(config.filter === 'all' ? { filterOptions: options => options } : {}),
    ...(config.sort === 'ascending' ? { sortOptions: (a,b) => a.label.localeCompare(b.label) } : {}),
    ...(config.sort === 'descending' ? { sortOptions: (a,b) => b.label.localeCompare(a.label) } : {}),
    ...(config.grouped ? { groupBy: option => option.label[0], renderGroupLabel: group => h('strong', null, group) } : {}),
    ...(config.customRow ? { renderOption: (option, state) => h(Flow, { direction: 'inline', gap: 'sm', align: 'center' },
      h(Avatar, { name: option.label, decorative: true, size: 'sm' }),
      h('span', null, option.label, h('small', { style: { display: 'block' } }, option.value.toUpperCase())),
      state.selected ? h(Icon, { icon: checkIcon }) : null) } : {}),
    ...(config.limit !== 'all' ? { limit: Number(config.limit) } : {}),
    hideSelectedOptions: config.hideSelectedOptions, slotStyles: autocompleteSlots(config),
    ...(config.showCount ? { renderFooter: state => 'Showing ' + state.shown + ' of ' + state.matched } : {}),
    ...(config.paginate ? { hasMore: !more, loadMoreLabel: 'Load more countries', onLoadMore: () => { setMore(true); report?.('onLoadMore'); } } : {}),
    ...(config.creatable ? { creatable: true, createLabel: query => 'Create "' + query + '"', onCreateRequest: query => { setDraft(query); report?.('onCreateRequest', { length: query.length }); } } : {}),
    loading: config.results === 'loading', loadingText: 'Loading suggestions', emptyText: 'No matching countries',
    loadError: config.results === 'error' ? 'Unable to load suggestions' : undefined,
    popupWidth: config.popupWidth, placement: config.placement, dir: config.direction,
    ...(config.popupMinWidth !== 'inherit' ? { minPopupWidth: config.popupMinWidth } : {}),
    maxPopupHeight: config.maxPopupHeight === 'inherit' ? undefined : config.maxPopupHeight });
  const overrides = autocompleteTokens(config);
  const preview = Object.keys(overrides).length ? h(ThemeScope, { tokens: overrides }, field) : field;
  return h(Flow, { gap: 'sm', style: { inlineSize: '100%' } }, preview,
    config.creatable ? h(DialogRoot, { open: draft !== null, onOpenChange: open => { if (!open) setDraft(null); } },
      h(DialogHeader, null, h(DialogTitle, null, 'Create country')),
      h(DialogBody, null, h(TextField, { label: 'New country name', value: draft ?? '', onChange: e => setDraft(e.currentTarget.value) })),
      h(DialogFooter, null, h(Button, { type: 'button', variant: 'secondary', onClick: () => setDraft(null) }, 'Cancel'),
        h(Button, { type: 'button', onClick: approve, disabled: !draft?.trim() || options.some(option => option.label.toLowerCase() === draft?.trim().toLowerCase()) }, 'Approve and create'))) : null);
}
export const autocompletePlayground = {
  studio: true,
  measurementControls: () => ['variant','fieldSize'],
  sections: [
    { label: 'Appearance', keys: ['fieldSize','variant','fullWidth','labelPlacement','leadingIcon'] },
    { label: 'Field', keys: ['label','placeholder','initial','description','error','required','disabled','readOnly'] },
    { label: 'Selection', keys: ['multiple','freeSolo','clearable'] },
    { label: 'Options', keys: ['rich','customRow','grouped','hideSelectedOptions','optionPadding','listGap'] },
    { label: 'Popup', keys: ['popupWidth','placement','direction','popupMinWidth','maxPopupHeight','popupRadius'] },
    { label: 'Data', keys: ['autoHighlight','minSearchLength','filter','sort','limit','results','showCount','paginate'] },
    { label: 'Creation', keys: ['creatable'] },
    { label: 'Theme', keys: ['valueFont','labelFont'] },
  ],
  fields: [...collectionFields.filter(field => field.key !== 'invalid'),
    choice('labelPlacement', 'Label placement', 'outside', ['outside', 'floating']),
    choice('valueFont', 'Value font (px)', 'inherit', ['inherit','12','14','16','18']),
    choice('labelFont', 'Label font (px)', 'inherit', ['inherit','12','14','16']),
    bool('multiple', 'Multiple selection'), bool('freeSolo', 'Free text'), bool('clearable', 'Clearable'),
    bool('readOnly', 'Read-only'), bool('leadingIcon', 'Leading icon'), bool('rich', 'Rich options'), bool('grouped', 'Group options'),
    bool('customRow', 'Custom option component'), bool('hideSelectedOptions', 'Hide selected options'),
    choice('optionPadding', 'Option padding', 'inherit', ['inherit','4px','12px','20px']),
    choice('listGap', 'List spacing', 'inherit', ['inherit','0px','8px','16px']),
    choice('popupRadius', 'Popup radius', 'inherit', ['inherit','4px','12px','20px']),
    bool('autoHighlight', 'Automatic highlight'), choice('minSearchLength', 'Minimum search length', '0', ['0','1','2','3']),
    choice('filter', 'Filtering', 'local', ['local','all']),
    choice('sort', 'Sort order', 'original', ['original','ascending','descending']),
    choice('limit', 'Result limit', 'all', ['all','1','2','5']),
    bool('showCount', 'Result count'), bool('paginate', 'Load more results'), bool('creatable', 'Create with approval'),
    choice('results', 'Results state', 'ready', ['ready','loading','empty','error']),
    text('description', 'Helper text', ''), text('error', 'Error message', ''),
    choice('popupWidth', 'Popup width', 'trigger', ['trigger','content']),
    choice('placement', 'Placement', 'bottom-start', ['bottom-start','bottom-end','top-start','top-end']),
    choice('direction', 'Direction', 'ltr', ['ltr','rtl']),
    choice('popupMinWidth', 'Minimum popup width', 'inherit', ['inherit','240px','320px']),
    choice('maxPopupHeight', 'Maximum popup height', 'inherit', ['inherit','160px','240px','320px'])],
  presets: [
    { label: 'Multiple rich options', values: { multiple: true, grouped: true, rich: true, initial: 'id', labelPlacement: 'floating' } },
    { label: 'Custom text', values: { freeSolo: true, clearable: true, labelPlacement: 'floating' } },
    { label: 'Advanced list', values: { customRow: true, sort: 'ascending', limit: '2', showCount: true, popupWidth: 'content', popupMinWidth: '320px' } },
    { label: 'Managed creation', values: { creatable: true, showCount: true } },
    { label: 'Loading', values: { results: 'loading' } },
  ],
  Preview({ config, report }) {
    return h(AutocompletePreview, { key: JSON.stringify([config.initial, config.multiple, config.freeSolo]), config, report });
  },
  source(config) {
    const options = config.results === 'empty' ? [] : autocompleteOptions(config);
    const initial = autocompleteInitial(config);
    const managed = config.creatable || config.paginate;
    const valueType = config.freeSolo ? (config.multiple ? 'readonly AutocompleteFreeValue[]' : 'AutocompleteFreeValue | null') : (config.multiple ? 'readonly string[]' : 'string');
    const props = [attribute('label', label(config, 'Country'), ''), attribute('placeholder', config.placeholder, ''),
      managed ? 'options={options}' : 'options={' + JSON.stringify(options, null, 2) + '}',
      ...(selectionAttributes(config).filter(prop => !prop.startsWith('defaultValue') && !prop.startsWith('aria-invalid'))),
      attribute('labelPlacement', config.labelPlacement, 'outside'), flag('multiple', config.multiple), flag('freeSolo', config.freeSolo),
      config.multiple ? "removeLabel={label => 'Remove ' + label}" : '',
      managed ? 'value={value} onValueChange={setValue}' : config.initial ? 'defaultValue={' + JSON.stringify(initial) + '}' : '',
      flag('readOnly', config.readOnly), flag('clearable', config.clearable), config.clearable ? 'clearLabel="Clear selection"' : '',
      flag('autoHighlight', config.autoHighlight), config.minSearchLength !== '0' ? 'minSearchLength={' + config.minSearchLength + '}' : '',
      config.filter === 'all' ? 'filterOptions={options => options}' : '',
      config.sort === 'ascending' ? 'sortOptions={(a, b) => a.label.localeCompare(b.label)}' : config.sort === 'descending' ? 'sortOptions={(a, b) => b.label.localeCompare(a.label)}' : '',
      config.grouped ? 'groupBy={option => option.label[0] ?? ""} renderGroupLabel={group => <strong>{group}</strong>}' : '',
      config.customRow ? 'renderOption={(option, state) => <Flow direction="inline" gap="sm" align="center"><Avatar name={option.label} decorative size="sm" /><span>{option.label}<small style={{ display: "block" }}>{option.value.toUpperCase()}</small></span>{state.selected && <Icon icon={checkIcon} />}</Flow>}' : '',
      config.limit !== 'all' ? 'limit={' + config.limit + '}' : '', flag('hideSelectedOptions', config.hideSelectedOptions),
      Object.keys(autocompleteSlots(config)).length ? 'slotStyles={' + JSON.stringify(autocompleteSlots(config), null, 2) + '}' : '',
      config.showCount ? 'renderFooter={state => "Showing " + state.shown + " of " + state.matched}' : '',
      config.paginate ? 'hasMore={!more} loadMoreLabel="Load more countries" onLoadMore={() => setMore(true)}' : '',
      config.creatable ? 'creatable createLabel={query => \'Create "\' + query + \'"\'} onCreateRequest={setDraft}' : '',
      config.results === 'loading' ? 'loading' : '', config.results === 'loading' ? 'loadingText="Loading suggestions"' : '',
      'emptyText="No matching countries"', config.results === 'error' ? 'loadError="Unable to load suggestions"' : '',
      attribute('description', config.description, ''), attribute('error', config.error, ''),
      attribute('popupWidth', config.popupWidth, 'trigger'), attribute('placement', config.placement, 'bottom-start'),
      attribute('dir', config.direction, 'ltr'), attribute('minPopupWidth', config.popupMinWidth, 'inherit'),
      attribute('maxPopupHeight', config.maxPopupHeight, 'inherit'), config.leadingIcon ? 'leading={<Icon icon={userIcon} />}' : ''];
    const overrides = autocompleteTokens(config);
    const themed = Object.keys(overrides).length > 0;
    const jsx = markup('Autocomplete', props);
    const imports = [importLine('Autocomplete' + (managed && config.freeSolo ? ', type AutocompleteFreeValue' : ''), 'combobox'),
      ...(config.leadingIcon ? iconImports('userIcon', 'user') : []),
      ...(config.customRow ? [importLine('Flow', 'layout'), importLine('Avatar', 'avatar'), ...iconImports('checkIcon', 'check')] : []),
      ...(themed ? ["import { ThemeScope } from '@vyrnforge/react';"] : [])];
    const field = themed ? markup('ThemeScope', ['tokens={' + JSON.stringify(overrides, null, 2) + '}'], jsx) : jsx;
    if (!managed) return snippet(imports, field);
    imports.push("import { useState } from 'react';");
    const setup = [
      'const [value, setValue] = useState<' + valueType + '>(' + JSON.stringify(initial) + ');',
      ...(config.paginate ? ['const [more, setMore] = useState(false);'] : []),
      ...(config.creatable ? ['const [added, setAdded] = useState<{ value: string; label: string }[]>([]);', 'const [draft, setDraft] = useState<string | null>(null);'] : []),
      'const options = [...' + JSON.stringify(options) + (config.paginate ? ', ...(more ? ' + JSON.stringify(extraAutocompleteOptions) + ' : [])' : '') + (config.creatable ? ', ...added' : '') + '];',
    ];
    if (!config.creatable) return snippet(imports, field, { setup });
    imports.push(importLine('DialogRoot, DialogHeader, DialogTitle, DialogBody, DialogFooter', 'dialog'), importLine('TextField', 'text-field'), importLine('Button', 'button'));
    setup.push('function approve() {', '  const name = draft?.trim();', '  if (!name || options.some(option => option.label.toLowerCase() === name.toLowerCase())) return;',
      '  const value = "custom:" + name;', '  setAdded(old => [...old, { value, label: name }]);',
      '  const selected = ' + (config.freeSolo ? '{ kind: "option" as const, value }' : 'value') + ';',
      '  setValue(' + (config.multiple ? 'old => [...old, selected]' : 'selected') + ');', '  setDraft(null);', '}');
    const dialog = '<DialogRoot open={draft !== null} onOpenChange={open => { if (!open) setDraft(null); }}>\n' +
      '  <DialogHeader><DialogTitle>Create country</DialogTitle></DialogHeader>\n' +
      '  <DialogBody><TextField label="New country name" value={draft ?? ""} onChange={e => setDraft(e.currentTarget.value)} /></DialogBody>\n' +
      '  <DialogFooter><Button type="button" variant="secondary" onClick={() => setDraft(null)}>Cancel</Button><Button type="button" onClick={approve} disabled={!draft?.trim() || options.some(option => option.label.toLowerCase() === draft?.trim().toLowerCase())}>Approve and create</Button></DialogFooter>\n</DialogRoot>';
    return snippet(imports, '<>\n' + indent(field, 2) + '\n' + indent(dialog, 2) + '\n</>', { setup });
  },
};


const switchGeometry = config => ({
  trackWidth: config.trackWidth + 'px',
  trackHeight: config.trackHeight + 'px',
  thumbSize: config.thumbSize + 'px',
  trackRadius: config.trackRadius + 'px',
  thumbRadius: config.thumbRadius + 'px',
});
const switchArtwork = config => config.artwork === 'check / close'
  ? { checked: h(Icon, { icon: checkIcon }), unchecked: h(Icon, { icon: closeIcon }) }
  : config.artwork === 'moon / sun'
    ? { checked: h(Icon, { icon: moonIcon }), unchecked: h(Icon, { icon: sunIcon }) } : undefined;
function SwitchPreview({ config, update }) {
  const name = label(config, 'Notifications');
  const artwork = switchArtwork(config);
  const control = h(Switch, {
    ...(config.visibleLabel ? { label: name, labelPlacement: config.labelPlacement } : { 'aria-label': name }),
    checked: config.checked, onCheckedChange: next => update('checked', next),
    size: config.size, shape: config.shape === 'theme' ? undefined : config.shape,
    variant: config.variant, color: config.color,
    disabled: config.disabled, readOnly: config.readOnly, loading: config.loading, required: config.required,
    ...(artwork && config.artworkPlacement === 'thumb' ? { thumbArtwork: artwork } : {}),
    ...(artwork && config.artworkPlacement === 'track' ? { trackArtwork: artwork } : {}),
    ...(config.artwork === 'state labels' ? { trackLabels: { checked: config.checkedLabel, unchecked: config.uncheckedLabel } } : {}),
  });
  return measurementSpecimen(config.customGeometry ? h(ThemeScope, { tokens: { switch: switchGeometry(config) } }, control) : control);
}
const switchLength = (key, title, value, min, max) => ({
  kind: 'number', key, label: title, default: value, min, max, step: 1,
  available: c => c.customGeometry, hideWhenUnavailable: true,
});
export const switchPlayground = {
  studio: true,
  measurementZoom: 'fit',
  measurementControls: () => ['variant','size'],
  sections: [{"label":"Appearance","keys":["size","shape","variant","color"]},{"label":"Content","keys":["label","visibleLabel","labelPlacement","artwork","artworkPlacement","checkedLabel","uncheckedLabel"]},{"label":"State","keys":["checked","disabled","readOnly","loading","required"]},{"label":"Theme","keys":["customGeometry","trackWidth","trackHeight","thumbSize","trackRadius","thumbRadius"]}],
  fields: [text('label', 'Label', 'Notifications'),
    { ...bool('visibleLabel', 'Visible label'), default: true },
    { ...choice('labelPlacement', 'Label placement', 'end', ['start', 'end']), available: c => c.visibleLabel, hideWhenUnavailable: true },
    choice('size', 'Size', 'md', ['sm', 'md', 'lg']),
    choice('shape', 'Shape', 'theme', ['theme', 'pill', 'rounded', 'square']),
    choice('variant', 'Variant', 'filled', ['filled', 'outlined']),
    choice('color', 'Color', 'accent', ['accent', 'success', 'warning', 'info', 'danger']),
    { ...bool('checked', 'Checked'), default: true },
    bool('disabled', 'Disabled'), bool('readOnly', 'Read-only'), bool('loading', 'Loading'), bool('required', 'Required'),
    choice('artwork', 'Artwork', 'none', ['none', 'check / close', 'moon / sun', 'state labels']),
    { ...choice('artworkPlacement', 'Artwork placement', 'thumb', ['thumb', 'track']), available: c => c.artwork === 'check / close' || c.artwork === 'moon / sun', hideWhenUnavailable: true },
    { ...text('checkedLabel', 'Checked label', 'On'), available: c => c.artwork === 'state labels', hideWhenUnavailable: true },
    { ...text('uncheckedLabel', 'Unchecked label', 'Off'), available: c => c.artwork === 'state labels', hideWhenUnavailable: true },
    bool('customGeometry', 'Custom theme geometry'),
    switchLength('trackWidth', 'Medium track width (px)', 44, 24, 120),
    switchLength('trackHeight', 'Medium track height (px)', 24, 16, 64),
    switchLength('thumbSize', 'Medium thumb size (px)', 18, 8, 56),
    switchLength('trackRadius', 'Track radius (px)', 24, 0, 64),
    switchLength('thumbRadius', 'Thumb radius (px)', 24, 0, 64)],
  presets: [{"label":"Day and night","values":{"artwork":"moon / sun"}},{"label":"State labels","values":{"artwork":"state labels"}},{"label":"Loading","values":{"loading":true}}],
  Preview: SwitchPreview,
  source(config) {
    const name = label(config, 'Notifications');
    const imports = [importLine('Switch', 'switch')];
    const props = [attribute(config.visibleLabel ? 'label' : 'aria-label', name),
      config.visibleLabel ? attribute('labelPlacement', config.labelPlacement, 'end') : '',
      attribute('size', config.size, 'md'), config.shape === 'theme' ? '' : attribute('shape', config.shape),
      attribute('variant', config.variant, 'filled'), attribute('color', config.color, 'accent'),
      flag('defaultChecked', config.checked), flag('disabled', config.disabled), flag('readOnly', config.readOnly),
      flag('loading', config.loading), flag('required', config.required)];
    if (config.artwork === 'state labels') {
      props.push('trackLabels={{ checked: ' + JSON.stringify(config.checkedLabel) + ', unchecked: ' + JSON.stringify(config.uncheckedLabel) + ' }}');
    } else if (config.artwork !== 'none') {
      const checked = config.artwork === 'check / close' ? 'check' : 'moon';
      const unchecked = config.artwork === 'check / close' ? 'close' : 'sun';
      imports.push(...iconImports(checked + 'Icon', checked), ...iconImports(unchecked + 'Icon', unchecked));
      props.push(config.artworkPlacement + 'Artwork={{ checked: <Icon icon={' + checked + 'Icon} />, unchecked: <Icon icon={' + unchecked + 'Icon} /> }}');
    }
    let jsx = markup('Switch', props);
    if (config.customGeometry) {
      imports.push("import { ThemeScope } from '@vyrnforge/react';");
      jsx = markup('ThemeScope', ['tokens={{ switch: ' + JSON.stringify(switchGeometry(config)) + ' }}'], jsx);
    }
    return snippet(imports, jsx);
  },
};


const navigationDestinations = [
  ['overview', 'Overview', homeIcon, 'homeIcon', 'home'],
  ['projects', 'Projects', folderIcon, 'folderIcon', 'folder'],
  ['settings', 'Settings', settingsIcon, 'settingsIcon', 'settings'],
];

const sideNavCanCollapse = config => config.layout === 'standard' && config.orientation === 'vertical' && config.artwork && config.composition === 'flat' && !config.trailing;
function SideNavPreview({ config, update, report }) {
  const id = useId();
  const [focusName, setFocusName] = useState('');
  const canCollapse = sideNavCanCollapse(config);
  const collapsed = canCollapse && config.collapsed;
  const link = ([key, name, icon]) => h(SideNavItem, { key },
    h(SideNavLink, { href: '#' + id + '-' + key, current: config.current === key,
      title: collapsed ? name : undefined,
      leading: config.artwork ? h(Icon, { icon }) : undefined,
      trailing: config.trailing && key === 'projects' ? '4' : undefined,
      onFocus: () => setFocusName(name), onBlur: () => setFocusName(''),
      onClick: event => {
        if (!event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
          event.preventDefault(); update('current', key); report?.('Destination selected', { destination: key });
        }
      } }, name));
  const group = (name, children) => h(SideNavGroup, null,
    h(SideNavGroupLabel, null, name), h(SideNavList, null, children));
  const tree = config.composition === 'grouped'
    ? [group('Workspace', navigationDestinations.slice(0, 2).map(link)), group('Administration', [link(navigationDestinations[2])])]
    : config.composition === 'branch'
      ? [h(SideNavList, null, link(navigationDestinations[0]),
        h(SideNavItem, null, h(SideNavBranch, { open: config.branchOpen,
          onOpenChange: open => { update('branchOpen', open); report?.('onOpenChange', { open }); } },
          h(SideNavBranchTrigger, null, 'Project folders'),
          h(SideNavBranchContent, null, h(SideNavList, null, link(navigationDestinations[1]))))),
        link(navigationDestinations[2]))]
      : [h(SideNavList, null, ...navigationDestinations.map(link))];
  return h(Flow, { gap: 'sm', style: { inlineSize: '100%' } },
    canCollapse ? h(Button, { variant: 'secondary', size: 'sm', 'aria-controls': id, 'aria-expanded': !collapsed,
      onClick: () => update('collapsed', !collapsed) }, collapsed ? 'Expand navigation' : 'Collapse navigation') : null,
    h('div', { style: { maxInlineSize: config.layout === 'bottom' ? '24rem' : config.orientation === 'horizontal' ? '100%' : collapsed ? '4rem' : '15rem' } },
      h(SideNav, { id, 'aria-label': 'Workspace', variant: config.variant, size: config.size,
        orientation: config.layout === 'bottom' ? undefined : config.orientation, collapsed, layout: config.layout }, ...tree)),
    collapsed && focusName ? h(Text, { as: 'p', variant: 'body-sm', 'aria-hidden': true }, 'Navigation: ' + focusName) : null,
    h(Text, { variant: 'body-sm', tone: 'secondary' }, 'Current page is authored by the application.'));
}

export const sideNavPlayground = {
  studio: true,
  sections: [{ label: 'Appearance', keys: ['variant','size','layout','orientation','artwork','collapsed'] },
    { label: 'Navigation', keys: ['current','composition','trailing','branchOpen','controlledBranch'] }],
  presets: [{ label: 'Collapsed rail', values: { collapsed: true } }, { label: 'Horizontal navigation', values: { orientation: 'horizontal' } },
    { label: 'Bottom navigation', values: { layout: 'bottom' } }, { label: 'Grouped destinations', values: { composition: 'grouped', trailing: true } },
    { label: 'Expandable branch', values: { composition: 'branch', branchOpen: true } },
    { label: 'Controlled branch', values: { composition: 'branch', branchOpen: true, controlledBranch: true } }],
  fields: [
    choice('variant', 'Variant', 'subtle', ['subtle', 'filled', 'outlined', 'minimal']),
    choice('size', 'Size', 'md', ['sm', 'md', 'lg']),
    choice('layout', 'Layout', 'standard', ['standard', 'bottom']),
    { ...choice('orientation', 'Orientation', 'vertical', ['vertical', 'horizontal']), available: config => config.layout !== 'bottom', hideWhenUnavailable: true },
    choice('current', 'Current destination', 'overview', ['overview', 'projects', 'settings']),
    { ...bool('artwork', 'Leading icons'), default: true },
    { ...bool('collapsed', 'Collapsed rail'), available: sideNavCanCollapse, hideWhenUnavailable: true },
    { ...choice('composition', 'Composition', 'flat', ['flat', 'grouped', 'branch']), available: config => config.layout === 'standard' && config.orientation === 'vertical' && !config.collapsed, hideWhenUnavailable: true },
    { ...bool('trailing', 'Project count'), available: config => config.layout === 'standard' && !config.collapsed, hideWhenUnavailable: true },
    { ...bool('branchOpen', 'Branch expanded'), available: config => config.composition === 'branch', hideWhenUnavailable: true },
    { ...bool('controlledBranch', 'Controlled branch source'), available: config => config.composition === 'branch', hideWhenUnavailable: true },
  ],
  Preview: SideNavPreview,
  source(config) {
    const names = ['SideNav', 'SideNavList', 'SideNavItem', 'SideNavLink'];
    if (config.composition === 'grouped') names.push('SideNavGroup', 'SideNavGroupLabel');
    if (config.composition === 'branch') names.push('SideNavBranch', 'SideNavBranchTrigger', 'SideNavBranchContent');
    const imports = [importLine(names.join(', '), 'side-nav')];
    if (config.artwork) imports.push(importLine('Icon', 'icon'), ...navigationDestinations.map(([, , , symbol, path]) =>
      "import { " + symbol + " } from '@vyrnforge/icons/" + path + "';"));
    const collapsed = sideNavCanCollapse(config) && config.collapsed;
    const setup = [];
    if (collapsed) {
      imports.push("import { useId, useState } from 'react';", importLine('Button', 'button'));
      setup.push('const id = useId();', 'const [collapsed, setCollapsed] = useState(true);', 'const [focusName, setFocusName] = useState("");');
    }
    if (config.composition === 'branch' && config.controlledBranch) {
      imports.push("import { useState } from 'react';"); setup.push('const [open, setOpen] = useState(' + config.branchOpen + ');');
    }
    const items = navigationDestinations.map(([key, name, , symbol]) => markup('SideNavItem', [],
      markup('SideNavLink', ['href="/' + key + '"', flag('current', config.current === key),
        config.artwork ? 'leading={<Icon icon={' + symbol + '} />}' : '',
        config.trailing && key === 'projects' ? 'trailing="4"' : '',
        collapsed ? 'title="' + name + '"' : '', collapsed ? 'onFocus={() => setFocusName("' + name + '")}' : '',
        collapsed ? 'onBlur={() => setFocusName("")}' : ''], name)));
    const list = children => markup('SideNavList', [], children.join('\n'));
    const group = (name, children) => markup('SideNavGroup', [], [markup('SideNavGroupLabel', [], name), list(children)].join('\n'));
    const tree = config.composition === 'grouped'
      ? [group('Workspace', items.slice(0, 2)), group('Administration', items.slice(2))].join('\n')
      : config.composition === 'branch'
        ? list([items[0], markup('SideNavItem', [], markup('SideNavBranch',
          [config.controlledBranch ? 'open={open}' : flag('defaultOpen', config.branchOpen), config.controlledBranch ? 'onOpenChange={setOpen}' : ''],
          [markup('SideNavBranchTrigger', [], 'Project folders'), markup('SideNavBranchContent', [], list([items[1]]))].join('\n'))), items[2]])
        : list(items);
    const nav = markup('SideNav', ['aria-label="Workspace"', attribute('variant', config.variant, 'subtle'),
      attribute('size', config.size, 'md'), attribute('layout', config.layout, 'standard'), config.layout === 'bottom' ? '' : attribute('orientation', config.orientation, 'vertical'),
      collapsed ? 'id={id}' : '', collapsed ? 'collapsed={collapsed}' : ''], tree);
    const jsx = collapsed ? '<>\n' + indent('<Button aria-controls={id} aria-expanded={!collapsed} onClick={() => setCollapsed(value => !value)}>{collapsed ? "Expand navigation" : "Collapse navigation"}</Button>\n' + nav + '\n{collapsed && focusName && <p aria-hidden="true">Navigation: {focusName}</p>}', 2) + '\n</>' : nav;
    return snippet(imports, jsx, { setup });
  },
};

const accountTabs = [
  ['overview', 'Overview', homeIcon, 'homeIcon', 'home', 'Account overview'],
  ['billing', 'Billing', fileIcon, 'fileIcon', 'file', 'Billing and invoices'],
  ['security', 'Security', settingsIcon, 'settingsIcon', 'settings', 'Security and access'],
];
function TabsPreview({ config, update, report }) {
  return h(TabsRoot, { value: config.selected, orientation: config.orientation, activation: config.activation, dir: config.direction,
    'data-vf-tabs-layout': config.orientation === 'vertical' && config.side ? 'side' : undefined,
    style: { inlineSize: '100%', minInlineSize: 0 },
    onValueChange: value => { report?.('onValueChange', { value }); update('selected', value); } },
    h(TabsList, { 'aria-label': 'Account sections',
      'data-vf-tabs-overflow': config.orientation === 'horizontal' ? config.overflow : undefined,
      'data-vf-tabs-appearance': config.appearance === 'pill' ? 'pill' : undefined,
      'data-vf-tabs-size': config.size === 'default' ? undefined : config.size },
      ...accountTabs.map(([value, name, icon, , , longName]) => h(TabsTab, { key: value, value, disabled: value === 'billing' && config.disabledBilling },
        config.artwork ? h('span', { 'data-vf-tabs-label': '' }, h(Icon, { icon }), config.longLabels ? longName : name) : config.longLabels ? longName : name))),
    ...accountTabs.map(([value, name]) => h(TabsPanel, { key: value, value }, name + ' settings')));
}
export const tabsPlayground = {
  studio: true,
  measurementControls: () => ['orientation','appearance','size'],
  sections: [{ label: 'Presentation', keys: ['orientation', 'appearance', 'size', 'overflow', 'side', 'artwork', 'longLabels'] },
    { label: 'Behavior', keys: ['activation', 'direction'] }, { label: 'Selection', keys: ['selected', 'disabledBilling', 'controlled'] }],
  presets: [{ label: 'Manual activation', values: { activation: 'manual' } }, { label: 'Vertical tabs', values: { orientation: 'vertical', side: true } },
    { label: 'Disabled tab', values: { disabledBilling: true } }, { label: 'RTL tabs', values: { direction: 'rtl' } },
    { label: 'Scrollable tabs', values: { overflow: 'scroll', longLabels: true, artwork: true, size: 'lg' } },
    { label: 'Pill tabs', values: { appearance: 'pill', artwork: true, size: 'md' } },
    { label: 'Controlled selection', values: { controlled: true } }],
  fields: [choice('orientation', 'Orientation', 'horizontal', ['horizontal', 'vertical']),
    choice('appearance', 'Appearance', 'underline', ['underline', 'pill']),
    choice('size', 'Size', 'default', ['default', 'sm', 'md', 'lg']),
    { ...choice('overflow', 'Horizontal overflow', 'wrap', ['wrap', 'scroll']), available: c => c.orientation === 'horizontal', hideWhenUnavailable: true },
    { ...bool('side', 'Side-by-side layout'), available: c => c.orientation === 'vertical', hideWhenUnavailable: true },
    bool('artwork', 'Leading icons'), bool('longLabels', 'Long labels'),
    choice('activation', 'Activation', 'automatic', ['automatic', 'manual']),
    choice('direction', 'Direction', 'ltr', ['ltr', 'rtl']),
    choice('selected', 'Selected tab', 'overview', ['overview', 'billing', 'security']),
    { ...bool('disabledBilling', 'Disable Billing'), available: c => c.selected !== 'billing', hideWhenUnavailable: true },
    bool('controlled', 'Controlled usage source')],
  Preview: TabsPreview,
  source(config) {
    const imports = [importLine('TabsRoot, TabsList, TabsTab, TabsPanel', 'tabs')];
    const setup = config.controlled ? ['const [value, setValue] = useState(' + JSON.stringify(config.selected) + ');'] : [];
    if (config.controlled) imports.push("import { useState } from 'react';");
    const list = markup('TabsList', ['aria-label="Account sections"',
      config.orientation === 'horizontal' ? 'data-vf-tabs-overflow=' + quoted(config.overflow) : '',
      config.appearance === 'pill' ? 'data-vf-tabs-appearance="pill"' : '',
      config.size !== 'default' ? 'data-vf-tabs-size=' + quoted(config.size) : ''], accountTabs.map(([value, name, , symbol, path, longName]) => {
      if (config.artwork) imports.push(...iconImports(symbol, path));
      const title = config.longLabels ? longName : name;
      return markup('TabsTab', ['value="' + value + '"', flag('disabled', value === 'billing' && config.disabledBilling)],
        config.artwork ? markup('span', ['data-vf-tabs-label=""'], '<Icon icon={' + symbol + '} />\n' + title) : title);
    }).join('\n'));
    const panels = accountTabs.map(([value, name]) => markup('TabsPanel', ['value="' + value + '"'], name + ' settings'));
    return snippet(imports, markup('TabsRoot', [config.controlled ? 'value={value}' : 'defaultValue="' + config.selected + '"',
      config.controlled ? 'onValueChange={setValue}' : '', attribute('orientation', config.orientation, 'horizontal'),
      attribute('activation', config.activation, 'automatic'), attribute('dir', config.direction, 'ltr'),
      config.orientation === 'vertical' && config.side ? 'data-vf-tabs-layout="side"' : '',
      'style={{ inlineSize: "100%", minInlineSize: 0 }}'], [list, ...panels].join('\n')), { setup });
  },
};

const menuPlacements = ['bottom-start', 'bottom-end', 'top-start', 'top-end', 'left-start', 'right-start', 'top', 'bottom', 'left', 'right', 'left-end', 'right-end'];
const menuActionItems = [
  ['edit', 'Edit', editIcon, 'editIcon', 'edit', 'Rename or update project details'],
  ['duplicate', 'Duplicate', copyIcon, 'copyIcon', 'copy', 'Create a separate copy'],
  ['archive', 'Archive', folderIcon, 'folderIcon', 'folder', 'Move out of active projects'],
  ['delete', 'Delete', trashIcon, 'trashIcon', 'trash', 'Request deletion'],
];
const exportItems = [
  ['csv', 'CSV', fileIcon, 'fileIcon', 'file', 'Comma-separated data'],
  ['pdf', 'PDF', fileIcon, 'fileIcon', 'file', 'Portable document'],
];
function MenuPreview({ config, update, report }) {
  const [lastAction, setLastAction] = useState('');
  const name = label(config, 'Actions');
  const select = action => { setLastAction(action); report?.('onSelect', { action }); };
  const art = icon => config.artwork ? h('span', { 'data-vf-menu-leading': '', 'aria-hidden': true }, h(Icon, { icon })) : null;
  const item = ([value, title, icon, , , description]) => h(MenuItem, { key: value, 'aria-label': title,
    'data-vf-text-value': title, 'aria-description': config.descriptions ? description : undefined, 'data-vf-menu-tone': value === 'delete' ? 'danger' : undefined,
    disabled: value === 'archive' && config.disabledArchive, onSelect: () => select(value) },
    art(icon), h('span', { 'data-vf-menu-label': '' }, title,
      config.descriptions ? h('span', { 'data-vf-menu-description': '' }, description) : null));
  return h(Flow, { gap: 'sm', style: { maxInlineSize: '28rem', inlineSize: '100%' } },
    h(Flow, { direction: 'inline', align: 'center', justify: 'space-between', wrap: 'wrap', gap: 'sm',
      style: { border: '1px solid var(--vf-color-border)', borderRadius: 'var(--vf-radius-surface)', padding: 'var(--vf-space-md)' } },
      h(Flow, { direction: 'inline', align: 'center', gap: 'sm' },
        h(Icon, { icon: folderIcon }), h(Flow, { gap: 'xs' }, h(Text, null, 'Project files'), h(Text, { tone: 'secondary', variant: 'body-sm' }, 'Example workspace'))),
      h(MenuRoot, { placement: config.placement, open: config.open,
        onOpenChange: open => { report?.('onOpenChange', { open }); update('open', open); } },
        h(MenuTrigger, { 'data-vf-button': '', 'data-vf-variant': 'secondary', 'data-vf-icon-only': config.trigger === 'icon' ? '' : undefined,
          'aria-label': name, title: config.trigger === 'icon' ? name : undefined, disabled: config.disabledTrigger },
          config.trigger === 'icon' ? h(Icon, { icon: moreHorizontalIcon }) : name,
          config.trigger === 'chevron' ? h(Icon, { icon: chevronDownIcon }) : null),
        h(MenuContent, { 'aria-label': name, style: { minInlineSize: 'min(' + config.width + 'rem, calc(100vw - 1rem))' } },
          ...menuActionItems.slice(0, 2).map(item),
          config.submenu ? h(MenuRoot, null,
            h(MenuTrigger, { 'aria-label': 'Export', 'data-vf-text-value': 'Export' }, art(downloadIcon), h('span', { 'data-vf-menu-label': '' }, 'Export')),
            h(MenuContent, { 'aria-label': 'Export options' }, ...exportItems.map(item))) : null,
          config.separator ? h(MenuSeparator) : null, item(menuActionItems[2]), config.danger ? item(menuActionItems[3]) : null))),
    h(Text, { role: 'status', variant: 'body-sm' }, lastAction ? 'Selected action: ' + lastAction : 'Choose an action. No external action is executed.'));
}
export const menuPlayground = {
  studio: true,
  sections: [{ label: 'Presentation', keys: ['label', 'trigger', 'placement', 'width', 'artwork', 'descriptions', 'separator', 'submenu', 'danger'] },
    { label: 'State', keys: ['open', 'disabledTrigger', 'disabledArchive', 'controlled'] }],
  presets: [{ label: 'Nested submenu', values: { submenu: true } }, { label: 'Disabled action', values: { disabledArchive: true } },
    { label: 'Row actions', values: { trigger: 'icon', submenu: true } }, { label: 'Rich commands', values: { descriptions: true, danger: true, submenu: true, width: '16' } },
    { label: 'Top placement', values: { placement: 'top-start' } }, { label: 'Controlled open', values: { controlled: true } }],
  fields: [text('label', 'Trigger label', 'Actions'), choice('trigger', 'Trigger appearance', 'chevron', ['text', 'chevron', 'icon']),
    choice('placement', 'Preferred placement', 'bottom-start', menuPlacements), choice('width', 'Minimum menu width (rem)', '12', ['10', '12', '16']),
    { ...bool('artwork', 'Leading icons'), default: true }, bool('descriptions', 'Descriptions'), bool('danger', 'Destructive example'),
    { ...bool('separator', 'Separator'), default: true }, bool('submenu', 'Nested submenu'),
    { ...bool('open', 'Open'), available: c => !c.disabledTrigger, hideWhenUnavailable: true },
    bool('disabledTrigger', 'Disable trigger'), bool('disabledArchive', 'Disable Archive'), bool('controlled', 'Controlled usage source')],
  Preview: MenuPreview,
  source(config) {
    const name = label(config, 'Actions');
    const imports = [importLine('MenuRoot, MenuTrigger, MenuContent, MenuItem' + (config.separator ? ', MenuSeparator' : ''), 'menu'), "import '@vyrnforge/react/button';"];
    const setup = config.controlled ? ['const [open, setOpen] = useState(' + config.open + ');'] : [];
    if (config.controlled) imports.push("import { useState } from 'react';");
    const icon = (symbol, path) => { imports.push(...iconImports(symbol, path)); return '<Icon icon={' + symbol + '} />'; };
    const art = (symbol, path) => config.artwork ? markup('span', ['data-vf-menu-leading=""', 'aria-hidden="true"'], icon(symbol, path)) : '';
    const item = ([value, title, , symbol, path, description]) => markup('MenuItem', ['aria-label=' + quoted(title), 'data-vf-text-value=' + quoted(title), config.descriptions ? 'aria-description=' + quoted(description) : '',
      value === 'delete' ? 'data-vf-menu-tone="danger"' : '', flag('disabled', value === 'archive' && config.disabledArchive),
      'onSelect={() => onAction("' + value + '")}'], [art(symbol, path), markup('span', ['data-vf-menu-label=""'], [title,
        config.descriptions ? markup('span', ['data-vf-menu-description=""'], description) : ''].filter(Boolean).join('\n'))].filter(Boolean).join('\n'));
    const nested = config.submenu ? markup('MenuRoot', [], [
      markup('MenuTrigger', ['aria-label="Export"', 'data-vf-text-value="Export"'], [art('downloadIcon', 'download'), markup('span', ['data-vf-menu-label=""'], 'Export')].filter(Boolean).join('\n')),
      markup('MenuContent', ['aria-label="Export options"'], exportItems.map(item).join('\n'))].join('\n')) : '';
    const items = [...menuActionItems.slice(0, 2).map(item), nested, config.separator ? markup('MenuSeparator', []) : '', item(menuActionItems[2]), config.danger ? item(menuActionItems[3]) : ''].filter(Boolean);
    const trigger = config.trigger === 'icon' ? icon('moreHorizontalIcon', 'more-horizontal') : [content(name),
      config.trigger === 'chevron' ? icon('chevronDownIcon', 'chevron-down') : ''].filter(Boolean).join('\n');
    const jsx = markup('MenuRoot', [attribute('placement', config.placement, 'bottom-start'),
      config.controlled ? 'open={open}' : flag('defaultOpen', config.open), config.controlled ? 'onOpenChange={setOpen}' : ''],
      [markup('MenuTrigger', ['data-vf-button=""', 'data-vf-variant="secondary"', config.trigger === 'icon' ? 'data-vf-icon-only=""' : '',
        'aria-label=' + quoted(name), config.trigger === 'icon' ? 'title=' + quoted(name) : '', flag('disabled', config.disabledTrigger)], trigger),
        markup('MenuContent', ['aria-label=' + quoted(name), 'style={{ minInlineSize: "min(' + config.width + 'rem, calc(100vw - 1rem))" }}'], items.join('\n'))].join('\n'));
    return snippet(imports, jsx, { setup, signature: '{ onAction }: { onAction: (action: string) => void }' });
  },
};


const commandStudioItems = {
  open: ['Open', folderIcon, 'folderIcon', 'folder', 'Open the project', 'Ctrl+O'],
  edit: ['Rename', editIcon, 'editIcon', 'edit', 'Change the project name', 'F2'],
  copy: ['Duplicate', copyIcon, 'copyIcon', 'copy', 'Create a copy', 'Ctrl+D'],
  archive: ['Archive', fileIcon, 'fileIcon', 'file', 'Move to archive', ''],
  delete: ['Delete', trashIcon, 'trashIcon', 'trash', 'Remove the project', 'Del'],
  csv: ['CSV', downloadIcon, 'downloadIcon', 'download', 'Export as CSV', ''],
  pdf: ['PDF', fileIcon, 'fileIcon', 'file', 'Export as PDF', ''],
};
function commandStudioRow(config, Part, action, select) {
  const [title, icon, , , description, shortcut] = commandStudioItems[action];
  return h(Part, { key: action, 'aria-label': title, 'data-vf-text-value': title,
    'aria-description': config.descriptions ? description : undefined,
    disabled: action === 'archive' && config.disabledArchive,
    'data-vf-menu-tone': action === 'delete' ? 'danger' : undefined,
    onSelect: () => select(action) },
    config.artwork ? h('span', { 'data-vf-menu-leading': '', 'aria-hidden': true }, h(Icon, { icon })) : null,
    h('span', { 'data-vf-menu-label': '' }, title,
      config.descriptions ? h('span', { 'data-vf-menu-description': '' }, description) : null),
    config.shortcuts && shortcut ? h('span', { 'data-vf-menu-trailing': '', 'aria-hidden': true }, shortcut) : null);
}
function commandStudioSourceRow(config, part, action, imports) {
  const [title, , symbol, path, description, shortcut] = commandStudioItems[action];
  if (config.artwork) imports.push(...iconImports(symbol, path));
  return markup(part, ['aria-label=' + quoted(title), 'data-vf-text-value=' + quoted(title),
    config.descriptions ? 'aria-description=' + quoted(description) : '',
    flag('disabled', action === 'archive' && config.disabledArchive),
    action === 'delete' ? 'data-vf-menu-tone="danger"' : '', 'onSelect={() => onAction("' + action + '")}'],
    [config.artwork ? markup('span', ['data-vf-menu-leading=""', 'aria-hidden="true"'], '<Icon icon={' + symbol + '} />') : '',
      markup('span', ['data-vf-menu-label=""'], [title, config.descriptions ? markup('span', ['data-vf-menu-description=""'], description) : ''].filter(Boolean).join('\n')),
      config.shortcuts && shortcut ? markup('span', ['data-vf-menu-trailing=""', 'aria-hidden="true"'], shortcut) : ''].filter(Boolean).join('\n'));
}
const commandFields = [
  { ...bool('artwork', 'Leading icons'), default: true },
  bool('descriptions', 'Descriptions'), bool('shortcuts', 'Shortcut labels'),
  { ...bool('separator', 'Separator'), default: true }, bool('danger', 'Destructive example'),
  bool('disabledArchive', 'Disable Archive'),
];
const commandSections = [
  { label: 'Presentation', keys: ['artwork', 'descriptions', 'shortcuts', 'separator', 'danger'] },
  { label: 'State', keys: ['disabledArchive'] },
];
function MenubarPreview({ config, report }) {
  const [action, setAction] = useState('');
  const select = value => { setAction(value); report?.('onSelect', { action: value }); };
  const row = value => commandStudioRow(config, MenubarItem, value, select);
  const group = (name, children, disabled = false) => h(MenubarMenu, { key: name },
    h(MenubarTrigger, { disabled }, name),
    h(MenubarContent, { 'aria-label': name }, children));
  return h(Flow, { gap: 'sm', style: { inlineSize: '100%', maxInlineSize: '32rem' } },
    h(MenubarRoot, { 'aria-label': 'Workspace commands', dir: config.direction },
      group('File', [row('open'), config.submenu ? h(MenuRoot, { key: 'export' },
        h(MenuTrigger, { 'data-vf-text-value': 'Export' }, h('span', { 'data-vf-menu-label': '' }, 'Export')),
        h(MenuContent, { 'aria-label': 'Export options' }, row('csv'), row('pdf'))) : null,
        config.separator ? h(MenuSeparator, { key: 'separator' }) : null, row('archive')]),
      group('Edit', [row('edit'), row('copy'), config.danger ? row('delete') : null], config.disabledEdit)),
    h(Text, { role: 'status', variant: 'body-sm' }, action ? 'Selected action: ' + action : 'Choose a command. Shortcut labels are illustrative.'));
}
export const menubarPlayground = {
  studio: true,
  sections: [{ label: 'Presentation', keys: [...commandSections[0].keys, 'submenu', 'direction'] },
    { label: 'State', keys: ['disabledArchive', 'disabledEdit'] }],
  fields: [...commandFields, { ...bool('submenu', 'Nested export menu'), default: true },
    choice('direction', 'Command direction', 'ltr', ['ltr', 'rtl']), bool('disabledEdit', 'Disable Edit group')],
  presets: [{ label: 'Rich commands', values: { descriptions: true, shortcuts: true, danger: true } },
    { label: 'Disabled commands', values: { disabledArchive: true, disabledEdit: true } },
    { label: 'RTL menubar', values: { direction: 'rtl' } }],
  Preview: MenubarPreview,
  source(config) {
    const imports = [importLine('MenubarRoot, MenubarMenu, MenubarTrigger, MenubarContent, MenubarItem', 'menubar')];
    const menuParts = [...(config.submenu ? ['MenuRoot', 'MenuTrigger', 'MenuContent'] : []), ...(config.separator ? ['MenuSeparator'] : [])];
    if (menuParts.length) imports.push(importLine(menuParts.join(', '), 'menu'));
    const row = action => commandStudioSourceRow(config, 'MenubarItem', action, imports);
    const nested = config.submenu ? markup('MenuRoot', [], [
      markup('MenuTrigger', ['data-vf-text-value="Export"'], markup('span', ['data-vf-menu-label=""'], 'Export')),
      markup('MenuContent', ['aria-label="Export options"'], [row('csv'), row('pdf')].join('\n'))].join('\n')) : '';
    const group = (name, children, disabled = false) => markup('MenubarMenu', [], [
      markup('MenubarTrigger', [flag('disabled', disabled)], name),
      markup('MenubarContent', ['aria-label=' + quoted(name)], children.filter(Boolean).join('\n'))].join('\n'));
    const jsx = markup('MenubarRoot', ['aria-label="Workspace commands"', attribute('dir', config.direction, 'ltr')], [
      group('File', [row('open'), nested, config.separator ? markup('MenuSeparator', []) : '', row('archive')]),
      group('Edit', [row('edit'), row('copy'), config.danger ? row('delete') : ''], config.disabledEdit)].join('\n'));
    return snippet(imports, jsx, { signature: '{ onAction }: { onAction: (action: string) => void }' });
  },
};
function ContextMenuPreview({ config, update, report }) {
  const [action, setAction] = useState('');
  const menuId = useId();
  const hintId = useId();
  const select = value => { setAction(value); report?.('onSelect', { action: value }); };
  const row = value => commandStudioRow(config, ContextMenuItem, value, select);
  const actions = ['open', 'edit', 'copy', 'archive', ...(config.danger ? ['delete'] : [])];
  const targetName = label(config, 'Project file');
  return h(Flow, { gap: 'sm', style: { inlineSize: '100%', maxInlineSize: '32rem' } },
    h(ContextMenuRoot, { open: config.open, onOpenChange: open => { report?.('onOpenChange', { open }); update('open', open); } },
      h(ContextMenuTrigger, { role: 'group', 'aria-label': targetName, 'aria-describedby': hintId, 'aria-controls': menuId,
        style: { padding: tokens.space.md, border: '1px solid ' + colors.borderRequired, borderRadius: tokens.radius.surface } },
        h(Flow, { gap: 'xs' }, h(Text, null, targetName), h(Text, { id: hintId, variant: 'body-sm', tone: 'secondary' }, 'Right-click or press Shift+F10.'))),
      h(ContextMenuContent, { id: menuId, 'aria-label': 'File commands' },
        ...actions.slice(0, 3).map(row), config.separator ? h(MenuSeparator) : null, ...actions.slice(3).map(row))),
    h(MenuRoot, null, h(MenuTrigger, { 'data-vf-button': '', 'data-vf-variant': 'secondary' }, 'File actions'),
      h(MenuContent, { 'aria-label': 'File actions' }, ...actions.map(value => commandStudioRow(config, MenuItem, value, select)))),
    h(Text, { role: 'status', variant: 'body-sm' }, action ? 'Selected action: ' + action : 'Use either action surface. No external action is executed.'));
}
export const contextMenuPlayground = {
  studio: true,
  sections: [{ label: 'Presentation', keys: ['label', ...commandSections[0].keys] }, { label: 'State', keys: ['disabledArchive', 'open'] }],
  fields: [text('label', 'Context label', 'Project file'), ...commandFields, bool('open', 'Open')],
  presets: [{ label: 'Rich file actions', values: { descriptions: true, shortcuts: true, danger: true } },
    { label: 'Disabled action', values: { disabledArchive: true } }, { label: 'Open context menu', values: { open: true } }],
  Preview: ContextMenuPreview,
  source(config) {
    const imports = [importLine('ContextMenuRoot, ContextMenuTrigger, ContextMenuContent, ContextMenuItem', 'context-menu'),
      importLine('MenuRoot, MenuTrigger, MenuContent, MenuItem' + (config.separator ? ', MenuSeparator' : ''), 'menu'),
      importLine('Flow', 'layout'), importLine('Text', 'text'), "import { colors, tokens } from '@vyrnforge/react';", "import '@vyrnforge/react/button';", "import { useId, useState } from 'react';"];
    const actions = ['open', 'edit', 'copy', 'archive', ...(config.danger ? ['delete'] : [])];
    const name = label(config, 'Project file');
    const row = action => commandStudioSourceRow(config, 'ContextMenuItem', action, imports);
    const context = markup('ContextMenuRoot', ['open={open}', 'onOpenChange={setOpen}'], [
      markup('ContextMenuTrigger', ['role="group"', 'aria-label=' + quoted(name), 'aria-describedby={hintId}', 'aria-controls={menuId}', 'style={{ padding: tokens.space.md, border: "1px solid " + colors.borderRequired, borderRadius: tokens.radius.surface }}'],
        markup('Flow', ['gap="xs"'], [markup('Text', [], content(name)), markup('Text', ['id={hintId}', 'variant="body-sm"', 'tone="secondary"'], 'Right-click or press Shift+F10.')].join('\n'))),
      markup('ContextMenuContent', ['id={menuId}', 'aria-label="File commands"'], [...actions.slice(0,3).map(row), config.separator ? markup('MenuSeparator', []) : '', ...actions.slice(3).map(row)].filter(Boolean).join('\n'))].join('\n'));
    const fallback = markup('MenuRoot', [], [
      markup('MenuTrigger', ['data-vf-button=""', 'data-vf-variant="secondary"'], 'File actions'),
      markup('MenuContent', ['aria-label="File actions"'], actions.map(action => commandStudioSourceRow(config, 'MenuItem', action, imports)).join('\n'))].join('\n'));
    return snippet(imports, markup('Flow', ['gap="sm"'], [context, fallback].join('\n')), {
      setup: ['const [open, setOpen] = useState(' + config.open + ');', 'const menuId = useId();', 'const hintId = useId();'], signature: '{ onAction }: { onAction: (action: string) => void }' });
  },
};

import { Image } from '@vyrnforge/react/image';
import { Code, CodeBlock } from '@vyrnforge/react/code';
import { Kbd } from '@vyrnforge/react/kbd';
import { ToggleGroupRoot, ToggleGroupItem } from '@vyrnforge/react/toggle-group';

const typeVariants = ['display-lg','display-md','display-sm','heading-lg','heading-md','heading-sm','heading-xs','title-lg','title-md','title-sm','body-lg','body-md','body-sm','label-lg','label-md','label-sm','caption','overline'];
export const textPlayground = {
  studio: true,
  sections: [{label:'Typography',keys:['as','variant','tone','label']}],
  fields: [choice('as','Semantic element','p',['p','span','h2','h3','strong','em','blockquote']), choice('variant','Visual role','body-md',typeVariants),choice('tone','Tone','primary',['primary','secondary','accent','danger']),text('label','Content','Readable content')],
  presets: [{label:'Heading',values:{as:'h2',variant:'heading-lg'}},{label:'Caption',values:{as:'span',variant:'caption',tone:'secondary'}}],
  Preview: ({config:c}) => h(Text,{as:c.as,variant:c.variant,tone:c.tone},label(c,'Readable content')),
  source: c => snippet([importLine('Text','text')],markup('Text',[attribute('as',c.as),attribute('variant',c.variant),attribute('tone',c.tone)],content(label(c,'Readable content')))),
};
export const codePlayground = {
  studio:true,
  sections:[{label:'Content',keys:['label','block']}],
  fields:[text('label','Code','npm run build'),bool('block','Block presentation')],
  presets:[{label:'Inline command',values:{block:false}},{label:'Code block',values:{block:true}}],
  Preview:({config:c})=>h(Flow,{gap:'sm',style:{inlineSize:'100%',minInlineSize:0}},h(Code,null,label(c,'npm run build')),c.block?h(CodeBlock,null,label(c,'npm run build')):null),
  source:c=>snippet([importLine(c.block?'Code, CodeBlock':'Code','code')],c.block?'<>'+'\n'+indent(markup('Code',[],content(label(c,'npm run build'))),2)+'\n'+indent(markup('CodeBlock',[],content(label(c,'npm run build'))),2)+'\n</>':markup('Code',[],content(label(c,'npm run build')))),
};
export const kbdPlayground = {
  studio:true,measurementZoom:'2',
  sections:[{label:'Content',keys:['label']}],
  fields:[text('label','Key label','Ctrl')],
  presets:[{label:'Enter',values:{label:'Enter'}},{label:'Escape',values:{label:'Esc'}}],
  Preview:({config:c})=>measurementSpecimen(h(Kbd,null,label(c,'Ctrl'))),
  source:c=>snippet([importLine('Kbd','kbd')],markup('Kbd',[],content(label(c,'Ctrl')))),
};
const studioIcons = {bookmark:[bookmarkIcon,'bookmarkIcon'],heart:[heartIcon,'heartIcon'],check:[checkIcon,'checkIcon'],user:[userIcon,'userIcon']};
export const iconPlayground = {
  studio:true,measurementZoom:'3',measurementControls:()=>['size'],
  sections:[{label:'Appearance',keys:['icon','size','variant','shape','tone']},{label:'Accessibility',keys:['label']}],
  fields:[choice('icon','Icon','bookmark',Object.keys(studioIcons)),choice('size','Size','md',['sm','md','lg']),choice('variant','Variant','outlined',['outlined','filled']),choice('shape','Shape','rounded',['rounded','sharp']),choice('tone','Tone','primary',['primary','secondary','accent','danger']),text('label','Accessible label','Bookmark')],
  presets:[{label:'Filled heart',values:{icon:'heart',variant:'filled',label:'Favorite'}},{label:'Decorative check',values:{icon:'check',label:'',tone:'accent'}}],
  Preview:({config:c})=>measurementSpecimen(h(Icon,{icon:studioIcons[c.icon][0],size:c.size,variant:c.variant,shape:c.shape,tone:c.tone,label:c.label.trim()||undefined})),
  source:c=>snippet(iconImports(studioIcons[c.icon][1],c.icon),markup('Icon',['icon={'+studioIcons[c.icon][1]+'}',attribute('size',c.size),attribute('variant',c.variant),attribute('shape',c.shape),attribute('tone',c.tone),c.label.trim()?attribute('label',c.label.trim()):''])),
};
const studioImageSource = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='320' viewBox='0 0 640 320'%3E%3Crect width='640' height='320' fill='%23c4d6e8'/%3E%3Ccircle cx='495' cy='96' r='45' fill='%23f3dc91'/%3E%3Cpath d='M0 260 210 100 410 265 500 195 640 295V320H0Z' fill='%235b8071'/%3E%3C/svg%3E";
export const imagePlayground = {
  studio:true,
  sections:[{label:'Image',keys:['width','label','loading','decoding']}],
  fields:[choice('width','Intrinsic width','320',['160','320','640']),text('label','Alternative text','Illustration of green hills beneath a yellow sun'),choice('loading','Loading','eager',['eager','lazy']),choice('decoding','Decoding','async',['async','sync','auto'])],
  presets:[{label:'Full size',values:{width:'640'}},{label:'Decorative',values:{label:''}}],
  Preview:({config:c})=>h(Image,{src:studioImageSource,alt:c.label,width:Number(c.width),height:Number(c.width)/2,loading:c.loading,decoding:c.decoding}),
  source:c=>snippet([importLine('Image','image')],markup('Image',[attribute('src',studioImageSource),attribute('alt',c.label),'width={'+c.width+'}','height={'+Number(c.width)/2+'}',attribute('loading',c.loading),attribute('decoding',c.decoding)])),
};
const layoutChildren = () => ['First','Second','Third'].map(name=>h(Button,{key:name,variant:'secondary'},name));
export const layoutPlayground = {
  studio:true,canvas:'wide',
  sections:[{label:'Layout',keys:['mode','gap','direction','wrap','align','justify','minItemSize']}],
  fields:[choice('mode','Layout','flow',['flow','grid']),choice('gap','Gap','md',['none','xs','sm','md','lg','xl','2xl','3xl']),choice('direction','Direction','inline',['inline','block']),choice('wrap','Wrap','wrap',['wrap','nowrap']),choice('align','Alignment','center',['start','center','end','stretch','baseline']),choice('justify','Distribution','start',['start','center','end','space-between']),choice('minItemSize','Minimum grid item','8rem',['6rem','8rem','12rem'])],
  presets:[{label:'Vertical rhythm',values:{direction:'block',gap:'lg'}},{label:'Intrinsic grid',values:{mode:'grid',gap:'sm'}}],
  Preview:({config:c})=>h(Flow,{direction:c.direction,wrap:c.wrap,gap:c.gap,align:c.align,justify:c.justify,style:{inlineSize:'100%',minInlineSize:0}},c.mode==='grid'?h(AutoGrid,{gap:c.gap,minItemSize:c.minItemSize,style:{inlineSize:'100%',minInlineSize:0}},layoutChildren()):layoutChildren()),
  source:c=>{const buttons=['First','Second','Third'].map(v=>markup('Button',[attribute('variant','secondary')],v)).join('\n');return snippet([importLine(c.mode==='grid'?'Flow, AutoGrid':'Flow','layout'),importLine('Button','button')],markup('Flow',[attribute('direction',c.direction),attribute('wrap',c.wrap),attribute('gap',c.gap),attribute('align',c.align),attribute('justify',c.justify)],c.mode==='grid'?markup('AutoGrid',[attribute('gap',c.gap),attribute('minItemSize',c.minItemSize)],buttons):buttons));},
};
const groupValues = c => c.selected.split(',').map(v=>v.trim()).filter(v=>['day','week','month'].includes(v));
export const toggleGroupPlayground = {
  studio:true,
  sections:[{label:'Selection',keys:['type','selected','disabled']}],
  fields:[choice('type','Selection type','single',['single','multiple']),text('selected','Selected values','day'),bool('disabled','Disable month')],
  presets:[{label:'Multiple values',values:{type:'multiple',selected:'day,week'}},{label:'Disabled choice',values:{disabled:true}}],
  Preview:({config:c,update,report})=>h(ToggleGroupRoot,{type:c.type,value:c.type==='single'?(groupValues(c)[0]??''):groupValues(c),'aria-label':'Period',onValueChange:v=>{update('selected',Array.isArray(v)?v.join(','):v);report?.('onValueChange',v);}},['day','week','month'].map(v=>h(ToggleGroupItem,{key:v,value:v,disabled:v==='month'&&c.disabled},v))),
  source:c=>snippet([importLine('ToggleGroupRoot, ToggleGroupItem','toggle-group')],markup('ToggleGroupRoot',[attribute('type',c.type),'defaultValue={'+JSON.stringify(c.type==='single'?(groupValues(c)[0]??''):groupValues(c))+'}',attribute('aria-label','Period')],['day','week','month'].map(v=>markup('ToggleGroupItem',[attribute('value',v),flag('disabled',v==='month'&&c.disabled)],v)).join('\n'))),
};

import { RangeSliderRoot } from '@vyrnforge/react/range-slider';
import { SegmentedControlRoot, SegmentedControlItem } from '@vyrnforge/react/segmented-control';
import { ListboxRoot, ListboxOption } from '@vyrnforge/react/listbox';
import { MultiSelectRoot, MultiSelectTrigger, MultiSelectContent, MultiSelectOption } from '@vyrnforge/react/multi-select';
import { TagGroupRoot, TagGroupItem, TagGroupRemove } from '@vyrnforge/react/tag-group';
import { SplitButtonRoot, SplitButtonAction, SplitButtonTrigger, SplitButtonContent, SplitButtonItem } from '@vyrnforge/react/split-button';
import { ToolbarRoot, ToolbarButton, ToolbarSeparator } from '@vyrnforge/react/toolbar';

const num = (key,label,value,min,max)=>({kind:'number',key,label,default:value,min,max,step:1});
const selectOptions=['React','Vue','Angular'];
const normalizedSelection=c=>[...new Set(c.selected.split(',').map(v=>v.trim()).filter(v=>selectOptions.includes(v)))];
const optionsMarkup=(component,options,disabled)=>options.map(v=>markup(component,[attribute('value',v),flag('disabled',disabled&&v==='Vue')],v)).join('\n');
function listboxValue(c){const values=normalizedSelection(c);return c.mode==='multiple'?values:values[0]??'';}
const tagsFor=c=>[...new Set(c.tags.split(',').map(v=>v.trim()).filter(Boolean))].slice(0,8);
function TagStudio({config:c,report,update}){
  return h(TagGroupRoot,{'aria-label':'Project tags'},...tagsFor(c).map(v=>h(TagGroupItem,{key:v},v,c.removable?h(TagGroupRemove,{label:'Remove '+v,onClick:()=>{update('tags',tagsFor(c).filter(x=>x!==v).join(', '));report?.('onRemove',{value:v});}},'×'):null)));
}
export const additionalGuidePlaygrounds={
  'range-slider':{
    studio:true,fields:[num('start','Lower value',20,0,100),num('end','Upper value',80,0,100),choice('step','Step','5',['1','5','10']),bool('disabled','Disabled')],
    sections:[{label:'Range',keys:['start','end','step']},{label:'State',keys:['disabled']}],
    presets:[{label:'Narrow range',values:{start:40,end:60}},{label:'Disabled',values:{disabled:true}}],
    Preview:({config:c,update,report})=>h(RangeSliderRoot,{value:[Math.min(c.start,c.end),Math.max(c.start,c.end)],min:0,max:100,step:Number(c.step),startLabel:'Minimum price',endLabel:'Maximum price',disabled:c.disabled,style:{inlineSize:'100%'},onValueChange:v=>{update('start',v[0]);update('end',v[1]);report?.('onValueChange',{value:v});}}),
    source:c=>snippet([importLine('RangeSliderRoot','range-slider')],markup('RangeSliderRoot',['defaultValue={'+JSON.stringify([Math.min(c.start,c.end),Math.max(c.start,c.end)])+'}','step={'+c.step+'}','startLabel="Minimum price"','endLabel="Maximum price"',flag('disabled',c.disabled),'style={{ inlineSize: "100%" }}'])),
  },
  'segmented-control':{
    studio:true,fields:[choice('selected','Selected view','List',['List','Grid']),bool('disabled','Disable Grid')],
    sections:[{label:'Selection',keys:['selected','disabled']}],presets:[{label:'Grid selected',values:{selected:'Grid'}},{label:'Disabled Grid',values:{disabled:true}}],
    Preview:({config:c,update,report})=>h(SegmentedControlRoot,{value:c.selected,'aria-label':'View',onValueChange:v=>{update('selected',v);report?.('onValueChange',{value:v});}},...['List','Grid'].map(v=>h(SegmentedControlItem,{key:v,value:v,disabled:c.disabled&&v==='Grid'},v))),
    source:c=>snippet([importLine('SegmentedControlRoot, SegmentedControlItem','segmented-control')],markup('SegmentedControlRoot',[attribute('defaultValue',c.selected),'aria-label="View"'],['List','Grid'].map(v=>markup('SegmentedControlItem',[attribute('value',v),flag('disabled',c.disabled&&v==='Grid')],v)).join('\n'))),
  },
  listbox:{
    studio:true,fields:[choice('mode','Selection mode','single',['single','multiple']),text('selected','Selected values','React'),bool('disabled','Disable Vue')],
    sections:[{label:'Selection',keys:['mode','selected','disabled']}],presets:[{label:'Multiple selection',values:{mode:'multiple',selected:'React, Angular'}},{label:'Disabled option',values:{disabled:true}}],
    Preview:({config:c,update,report})=>h(ListboxRoot,{selectionMode:c.mode,value:listboxValue(c),'aria-label':'Frameworks',style:{inlineSize:'100%',maxInlineSize:'18rem'},onValueChange:v=>{update('selected',Array.isArray(v)?v.join(', '):v);report?.('onValueChange',{value:v});}},...selectOptions.map(v=>h(ListboxOption,{key:v,value:v,disabled:c.disabled&&v==='Vue'},v))),
    source:c=>snippet([importLine('ListboxRoot, ListboxOption','listbox')],markup('ListboxRoot',[attribute('selectionMode',c.mode),'defaultValue={'+JSON.stringify(listboxValue(c))+'}','aria-label="Frameworks"','style={{ inlineSize: "100%", maxInlineSize: "18rem" }}'],optionsMarkup('ListboxOption',selectOptions,c.disabled))),
  },
  'multi-select':{
    studio:true,fields:[text('selected','Selected values','React'),text('label','Trigger label','Choose frameworks'),bool('disabled','Disable control'),bool('disableOption','Disable Vue')],
    sections:[{label:'Selection',keys:['selected','label']},{label:'State',keys:['disabled','disableOption']}],presets:[{label:'Two selections',values:{selected:'React, Angular'}},{label:'Disabled',values:{disabled:true}}],
    Preview:({config:c,update,report})=>h(MultiSelectRoot,{value:normalizedSelection(c),disabled:c.disabled,onValueChange:v=>{update('selected',v.join(', '));report?.('onValueChange',{value:v});}},h(MultiSelectTrigger,null,label(c,'Choose frameworks')),h(MultiSelectContent,{'aria-label':'Frameworks'},...selectOptions.map(v=>h(MultiSelectOption,{key:v,value:v,disabled:c.disableOption&&v==='Vue'},v)))),
    source:c=>snippet([importLine('MultiSelectRoot, MultiSelectTrigger, MultiSelectContent, MultiSelectOption','multi-select')],markup('MultiSelectRoot',['defaultValue={'+JSON.stringify(normalizedSelection(c))+'}',flag('disabled',c.disabled)],markup('MultiSelectTrigger',[],content(label(c,'Choose frameworks')))+'\n'+markup('MultiSelectContent',['aria-label="Frameworks"'],optionsMarkup('MultiSelectOption',selectOptions,c.disableOption)))),
  },
  'tag-group':{
    studio:true,fields:[text('tags','Tags (comma separated)','Design, Engineering, Research'),{...bool('removable','Allow removal'),default:true}],
    sections:[{label:'Content',keys:['tags','removable']}],presets:[{label:'Read-only tags',values:{removable:false}},{label:'One tag',values:{tags:'Design'}}],
    Preview:TagStudio,
    source:c=>snippet([importLine(c.removable?'TagGroupRoot, TagGroupItem, TagGroupRemove':'TagGroupRoot, TagGroupItem','tag-group'),...(c.removable?["import { useState } from 'react';"]:[])],c.removable?markup('TagGroupRoot',['aria-label="Project tags"'],'{tags.map(tag => <TagGroupItem key={tag}>{tag}<TagGroupRemove label={"Remove " + tag} onClick={() => setTags(tags.filter(value => value !== tag))}>×</TagGroupRemove></TagGroupItem>)}'):markup('TagGroupRoot',['aria-label="Project tags"'],tagsFor(c).map(v=>markup('TagGroupItem',[],content(v))).join('\n')),c.removable?{setup:['const [tags, setTags] = useState('+JSON.stringify(tagsFor(c))+');']}:{}),
  },
  'split-button':{
    studio:true,fields:[text('label','Primary action','Save'),bool('disabled','Disable primary action'),bool('disableMenu','Disable menu trigger')],
    sections:[{label:'Content',keys:['label']},{label:'State',keys:['disabled','disableMenu']}],presets:[{label:'Primary disabled',values:{disabled:true}},{label:'Menu disabled',values:{disableMenu:true}}],
    Preview:({config:c,report})=>h(SplitButtonRoot,null,h(SplitButtonAction,{disabled:c.disabled,onClick:()=>report?.('onClick',{action:'save'})},label(c,'Save')),h(SplitButtonTrigger,{'aria-label':'More save options',disabled:c.disableMenu},'▾'),h(SplitButtonContent,{'aria-label':'Save options'},h(SplitButtonItem,{onSelect:()=>report?.('onSelect',{action:'copy'})},'Save as copy'))),
    source:c=>snippet([importLine('SplitButtonRoot, SplitButtonAction, SplitButtonTrigger, SplitButtonContent, SplitButtonItem','split-button')],markup('SplitButtonRoot',[],markup('SplitButtonAction',[flag('disabled',c.disabled)],content(label(c,'Save')))+'\n'+markup('SplitButtonTrigger',['aria-label="More save options"',flag('disabled',c.disableMenu)],'▾')+'\n'+markup('SplitButtonContent',['aria-label="Save options"'],markup('SplitButtonItem',[],'Save as copy')))),
  },
  toolbar:{
    studio:true,fields:[choice('orientation','Orientation','horizontal',['horizontal','vertical']),bool('disabled','Disable Italic'),{...bool('separator','Separator'),default:true}],
    sections:[{label:'Appearance',keys:['orientation','separator']},{label:'State',keys:['disabled']}],presets:[{label:'Vertical toolbar',values:{orientation:'vertical'}},{label:'Disabled command',values:{disabled:true}}],
    Preview:({config:c,report})=>h(ToolbarRoot,{'aria-label':'Formatting',orientation:c.orientation},h(ToolbarButton,{onClick:()=>report?.('onClick',{action:'bold'})},'Bold'),h(ToolbarButton,{disabled:c.disabled,onClick:()=>report?.('onClick',{action:'italic'})},'Italic'),c.separator?h(ToolbarSeparator):null,h(ToolbarButton,{onClick:()=>report?.('onClick',{action:'link'})},'Link')),
    source:c=>snippet([importLine(c.separator?'ToolbarRoot, ToolbarButton, ToolbarSeparator':'ToolbarRoot, ToolbarButton','toolbar')],markup('ToolbarRoot',['aria-label="Formatting"',attribute('orientation',c.orientation)], [markup('ToolbarButton',[],'Bold'),markup('ToolbarButton',[flag('disabled',c.disabled)],'Italic'),c.separator?markup('ToolbarSeparator',[]):'',markup('ToolbarButton',[],'Link')].filter(Boolean).join('\n'))),
  },
};

import { ColorPickerRoot, ColorPickerInput, ColorPickerTextInput, ColorPickerSwatch } from '@vyrnforge/react/color-picker';
import { FileUploaderRoot, FileUploaderInput, FileUploaderDropzone, FileUploaderList } from '@vyrnforge/react/file-uploader';
import { OTPFieldRoot, OTPFieldInput } from '@vyrnforge/react/otp-field';
import { PasswordFieldRoot, PasswordFieldInput, PasswordFieldToggle } from '@vyrnforge/react/password-field';
import { SearchFieldRoot, SearchFieldInput, SearchFieldClear } from '@vyrnforge/react/search-field';
import { CarouselRoot, CarouselViewport, CarouselSlide, CarouselPrevious, CarouselNext } from '@vyrnforge/react/carousel';
import { AccordionRoot, AccordionItem, AccordionHeader, AccordionTrigger, AccordionPanel } from '@vyrnforge/react/accordion';
import { DisclosureRoot, DisclosureTrigger, DisclosurePanel } from '@vyrnforge/react/disclosure';
import { SplitPanelRoot, SplitPanelPane, SplitPanelResizeHandle } from '@vyrnforge/react/split-panel';
import { PopoverRoot, PopoverTrigger, PopoverContent } from '@vyrnforge/react/popover';
import { PreviewCardRoot, PreviewCardTrigger, PreviewCardContent } from '@vyrnforge/react/preview-card';
import { FileInput } from '@vyrnforge/react/file-input';
import { Link } from '@vyrnforge/react/link';

const fieldFrame={inlineSize:'100%',minInlineSize:0,maxInlineSize:'24rem'};
const demoColor=c=>/^#[0-9a-f]{6}$/i.test(c.color)?c.color.toLowerCase():'#3366ff';
const placementOptions=['bottom-start','bottom-end','top-start','top-end','left','right'];
const fileAttrs=c=>[flag('multiple',c.multiple),flag('disabled',c.disabled),c.accept==='any'?'':attribute('accept',c.accept)];
const fileProps=c=>({multiple:c.multiple,disabled:c.disabled,accept:c.accept==='any'?undefined:c.accept});
const fileFields=[bool('multiple','Multiple files'),choice('accept','File hint','any',['any','.txt','image/*']),bool('disabled','Disabled')];
const reportFiles=(report,files)=>report?.('onFilesChange',{count:files.length});
const nativeFileSource=c=>markup('FileInput',['aria-label="Choose files"',...fileAttrs(c),'style={{ maxInlineSize: "100%" }}']);
const disclosureChildren=c=>markup('DisclosureTrigger',[],content(label(c,'Details')))+'\n'+markup('DisclosurePanel',[],content(c.message||'Additional information.'));
const accordionSections=['Overview','Details'];
const accordionValue=c=>{const values=c.selected.split(',').map(v=>v.trim()).filter(v=>accordionSections.includes(v));return c.mode==='multiple'?[...new Set(values)]:values[0]??'';};
const slideLabels=['First slide','Second slide','Third slide'];
const slideCount=c=>Number(c.count);
const carouselIndex=c=>Math.max(0,Math.min(slideCount(c)-1,Number(c.index)));
function carouselNodes(c){return slideLabels.slice(0,slideCount(c)).map((v,i)=>h(CarouselSlide,{key:v,'aria-label':(i+1)+' of '+slideCount(c)},v));}
function PreviewCardStudio({config:c,report,update}){
  const id=useId();
  return h(Flow,{gap:'sm'},h(PreviewCardRoot,{open:c.open,placement:c.placement,openDelay:Number(c.delay),closeDelay:150,onOpenChange:v=>{update('open',v);report?.('onOpenChange',{open:v});}},h(PreviewCardTrigger,null,h(Link,{href:'#'+id},label(c,'Profile'))),h(PreviewCardContent,null,c.message||'Profile preview')),h(Text,{as:'p',id,variant:'body-sm'},'Profile destination'));
}
Object.assign(additionalGuidePlaygrounds,{
  'color-picker':{
    studio:true,fields:[text('color','Hex color','#3366ff'),bool('disabled','Disabled'),{...bool('swatch','Show swatch'),default:true}],sections:[{label:'Color',keys:['color','swatch']},{label:'State',keys:['disabled']}],presets:[{label:'Warm color',values:{color:'#c2410c'}},{label:'Disabled',values:{disabled:true}}],
    Preview:({config:c,update,report})=>h(ColorPickerRoot,{value:demoColor(c),disabled:c.disabled,style:fieldFrame,onValueChange:v=>{update('color',v);report?.('onValueChange',{value:v});}},h(ColorPickerInput,{'aria-label':'Choose color'}),h(ColorPickerTextInput,{'aria-label':'Color value'}),c.swatch?h(ColorPickerSwatch):null),
    source:c=>snippet([importLine('ColorPickerRoot, ColorPickerInput, ColorPickerTextInput'+(c.swatch?', ColorPickerSwatch':''),'color-picker')],markup('ColorPickerRoot',[attribute('defaultValue',demoColor(c)),flag('disabled',c.disabled)],[markup('ColorPickerInput',['aria-label="Choose color"']),markup('ColorPickerTextInput',['aria-label="Color value"']),c.swatch?markup('ColorPickerSwatch',[]):''].filter(Boolean).join('\n'))),
  },
  'file-uploader':{
    studio:true,fields:[...fileFields,text('label','Dropzone label','Choose or drop files')],sections:[{label:'Acquisition',keys:['multiple','accept','disabled','label']}],presets:[{label:'Multiple text files',values:{multiple:true,accept:'.txt'}},{label:'Disabled',values:{disabled:true}}],
    Preview:({config:c,report})=>h(FileUploaderRoot,{style:fieldFrame,onFilesChange:f=>reportFiles(report,f)},h(FileUploaderDropzone,null,label(c,'Choose or drop files')),h(FileUploaderInput,{'aria-label':'Choose files',...fileProps(c),style:{maxInlineSize:'100%'}}),h(FileUploaderList)),
    source:c=>snippet([importLine('FileUploaderRoot, FileUploaderDropzone, FileUploaderInput, FileUploaderList','file-uploader')],markup('FileUploaderRoot',[],[markup('FileUploaderDropzone',[],content(label(c,'Choose or drop files'))),markup('FileUploaderInput',['aria-label="Choose files"',...fileAttrs(c),'style={{ maxInlineSize: "100%" }}']),markup('FileUploaderList',[])].join('\n'))),
  },
  'otp-field':{
    studio:true,fields:[choice('length','Code length','6',['4','6','8']),bool('disabled','Disabled'),bool('readOnly','Read only'),bool('required','Required')],sections:[{label:'Input',keys:['length','disabled','readOnly','required']}],presets:[{label:'Four digit code',values:{length:'4'}},{label:'Disabled',values:{disabled:true}}],
    Preview:({config:c,report})=>h(OTPFieldRoot,{key:c.length,length:Number(c.length),disabled:c.disabled,onValueChange:v=>report?.('onValueChange',{length:v.length}),style:fieldFrame},h(OTPFieldInput,{'aria-label':'Example verification code',placeholder:'Example code',readOnly:c.readOnly,required:c.required,style:{inlineSize:'100%'}})),
    source:c=>snippet([importLine('OTPFieldRoot, OTPFieldInput','otp-field')],markup('OTPFieldRoot',['length={'+c.length+'}',flag('disabled',c.disabled)],markup('OTPFieldInput',['aria-label="Example verification code"','placeholder="Example code"',flag('readOnly',c.readOnly),flag('required',c.required)]))),
  },
  'password-field':{
    studio:true,fields:[bool('visible','Visible'),bool('disabled','Disabled'),bool('readOnly','Read only'),choice('autocomplete','Autocomplete','current-password',['current-password','new-password'])],sections:[{label:'Input',keys:['visible','disabled','readOnly','autocomplete']}],presets:[{label:'Visible example',values:{visible:true}},{label:'Disabled',values:{disabled:true}}],
    Preview:({config:c,update,report})=>h(PasswordFieldRoot,{visible:c.visible,disabled:c.disabled,onVisibleChange:v=>{update('visible',v);report?.('onVisibleChange',{visible:v});},style:fieldFrame},h(PasswordFieldInput,{'aria-label':'Example password',placeholder:'Example only',autoComplete:c.autocomplete,readOnly:c.readOnly}),h(PasswordFieldToggle,{showLabel:'Show password',hideLabel:'Hide password'})),
    source:c=>snippet([importLine('PasswordFieldRoot, PasswordFieldInput, PasswordFieldToggle','password-field')],markup('PasswordFieldRoot',[flag('defaultVisible',c.visible),flag('disabled',c.disabled)],markup('PasswordFieldInput',['aria-label="Example password"','placeholder="Example only"',attribute('autoComplete',c.autocomplete),flag('readOnly',c.readOnly)])+'\n'+markup('PasswordFieldToggle',['showLabel="Show password"','hideLabel="Hide password"']))),
  },
  'search-field':{
    studio:true,fields:[text('query','Search query','forge'),text('placeholder','Placeholder','Search projects'),bool('disabled','Disabled'),{...bool('clear','Clear action'),default:true}],sections:[{label:'Search',keys:['query','placeholder','disabled','clear']}],presets:[{label:'Empty query',values:{query:''}},{label:'Disabled',values:{disabled:true}}],
    Preview:({config:c,update,report})=>h(SearchFieldRoot,{'aria-label':'Project search',value:c.query,style:fieldFrame,onValueChange:v=>{update('query',v);report?.('onValueChange',{value:v});}},h(SearchFieldInput,{'aria-label':'Search projects',placeholder:c.placeholder,disabled:c.disabled}),c.clear?h(SearchFieldClear,{'aria-label':'Clear search',disabled:c.disabled}):null),
    source:c=>snippet([importLine('SearchFieldRoot, SearchFieldInput'+(c.clear?', SearchFieldClear':''),'search-field')],markup('SearchFieldRoot',[attribute('defaultValue',c.query),'aria-label="Project search"'],markup('SearchFieldInput',['aria-label="Search projects"',attribute('placeholder',c.placeholder),flag('disabled',c.disabled)])+(c.clear?'\n'+markup('SearchFieldClear',['aria-label="Clear search"',flag('disabled',c.disabled)]):''))),
  },
  carousel:{
    studio:true,canvas:'wide',fields:[choice('count','Slide count','3',['2','3']),num('index','Active index',0,0,2)],sections:[{label:'Slides',keys:['count','index']}],presets:[{label:'Last slide',values:{index:2}},{label:'Two slides',values:{count:'2',index:0}}],
    Preview:({config:c,update,report})=>h(CarouselRoot,{'aria-label':'Featured items',index:carouselIndex(c),style:fieldFrame,onIndexChange:v=>{update('index',v);report?.('onIndexChange',{index:v});}},h(CarouselViewport,null,...carouselNodes(c)),h(CarouselPrevious,null,'Previous'),h(CarouselNext,null,'Next')),
    source:c=>snippet([importLine('CarouselRoot, CarouselViewport, CarouselSlide, CarouselPrevious, CarouselNext','carousel')],markup('CarouselRoot',['aria-label="Featured items"','defaultIndex={'+carouselIndex(c)+'}'],markup('CarouselViewport',[],slideLabels.slice(0,slideCount(c)).map((v,i)=>markup('CarouselSlide',[attribute('aria-label',(i+1)+' of '+slideCount(c))],v)).join('\n'))+'\n'+markup('CarouselPrevious',[],'Previous')+'\n'+markup('CarouselNext',[],'Next'))),
  },
  accordion:{
    studio:true,fields:[choice('mode','Mode','single',['single','multiple']),text('selected','Open sections','Overview'),bool('collapsible','Collapsible'),bool('disabled','Disable Details')],sections:[{label:'Behavior',keys:['mode','selected','collapsible','disabled']}],presets:[{label:'Both sections open',values:{mode:'multiple',selected:'Overview, Details'}},{label:'Collapsible',values:{collapsible:true}}],
    Preview:({config:c,update,report})=>h(AccordionRoot,{type:c.mode,value:accordionValue(c),collapsible:c.collapsible,style:fieldFrame,onValueChange:v=>{update('selected',Array.isArray(v)?v.join(', '):v);report?.('onValueChange',{value:v});}},...accordionSections.map(v=>h(AccordionItem,{key:v,value:v,disabled:c.disabled&&v==='Details'},h(AccordionHeader,{level:4},h(AccordionTrigger,null,v)),h(AccordionPanel,null,v+' content.')))),
    source:c=>snippet([importLine('AccordionRoot, AccordionItem, AccordionHeader, AccordionTrigger, AccordionPanel','accordion')],markup('AccordionRoot',[attribute('type',c.mode),'defaultValue={'+JSON.stringify(accordionValue(c))+'}',flag('collapsible',c.collapsible)],accordionSections.map(v=>markup('AccordionItem',[attribute('value',v),flag('disabled',c.disabled&&v==='Details')],markup('AccordionHeader',['level={4}'],markup('AccordionTrigger',[],v))+'\n'+markup('AccordionPanel',[],v+' content.'))).join('\n'))),
  },
  disclosure:{
    studio:true,fields:[text('label','Trigger label','Details'),text('message','Panel content','Additional information.'),bool('open','Open'),bool('disabled','Disabled')],sections:[{label:'Disclosure',keys:['label','message','open','disabled']}],presets:[{label:'Expanded',values:{open:true}},{label:'Disabled',values:{disabled:true}}],
    Preview:({config:c,update,report})=>h(DisclosureRoot,{open:c.open,disabled:c.disabled,style:fieldFrame,onOpenChange:v=>{update('open',v);report?.('onOpenChange',{open:v});}},h(DisclosureTrigger,null,label(c,'Details')),h(DisclosurePanel,null,c.message||'Additional information.')),
    source:c=>snippet([importLine('DisclosureRoot, DisclosureTrigger, DisclosurePanel','disclosure')],markup('DisclosureRoot',[flag('defaultOpen',c.open),flag('disabled',c.disabled)],disclosureChildren(c))),
  },
  'split-panel':{
    studio:true,canvas:'wide',fields:[num('size','Primary pane (%)',50,10,90)],sections:[{label:'Layout',keys:['size']}],presets:[{label:'Compact primary',values:{size:25}},{label:'Wide primary',values:{size:75}}],
    Preview:({config:c,update,report})=>h(SplitPanelRoot,{size:c.size,style:{inlineSize:'100%',minInlineSize:0},onSizeChange:v=>{update('size',v);report?.('onSizeChange',{size:v});}},h(SplitPanelPane,{id:'studio-primary-pane'},'Primary'),h(SplitPanelResizeHandle,{'aria-label':'Primary pane','aria-controls':'studio-primary-pane'}),h(SplitPanelPane,null,'Secondary')),
    source:c=>snippet([importLine('SplitPanelRoot, SplitPanelPane, SplitPanelResizeHandle','split-panel')],markup('SplitPanelRoot',['defaultSize={'+c.size+'}'],markup('SplitPanelPane',['id="primary-pane"'],'Primary')+'\n'+markup('SplitPanelResizeHandle',['aria-label="Primary pane"','aria-controls="primary-pane"'])+'\n'+markup('SplitPanelPane',[],'Secondary'))),
  },
  popover:{
    studio:true,fields:[text('label','Trigger label','Open details'),text('message','Popup content','Additional information.'),choice('placement','Placement','bottom-start',placementOptions),bool('open','Open')],sections:[{label:'Popover',keys:['label','message','placement','open']}],presets:[{label:'Open above',values:{open:true,placement:'top-start'}}],
    Preview:({config:c,update,report})=>h(PopoverRoot,{open:c.open,placement:c.placement,onOpenChange:v=>{update('open',v);report?.('onOpenChange',{open:v});}},h(PopoverTrigger,null,label(c,'Open details')),h(PopoverContent,{'aria-label':'Details'},c.message||'Additional information.')),
    source:c=>snippet([importLine('PopoverRoot, PopoverTrigger, PopoverContent','popover')],markup('PopoverRoot',[attribute('placement',c.placement),flag('defaultOpen',c.open)],markup('PopoverTrigger',[],content(label(c,'Open details')))+'\n'+markup('PopoverContent',['aria-label="Details"'],content(c.message||'Additional information.')))),
  },
  'preview-card':{
    studio:true,fields:[text('label','Link label','Profile'),text('message','Preview content','Profile preview'),choice('placement','Placement','bottom-start',placementOptions),choice('delay','Open delay (ms)','200',['0','200','500']),bool('open','Open')],sections:[{label:'Preview',keys:['label','message','placement','delay','open']}],presets:[{label:'Immediate preview',values:{delay:'0'}},{label:'Open above',values:{open:true,placement:'top-start'}}],
    Preview:PreviewCardStudio,
    source:c=>snippet([importLine('PreviewCardRoot, PreviewCardTrigger, PreviewCardContent','preview-card'),importLine('Link','link')],'<>'+'\n'+indent(markup('PreviewCardRoot',[attribute('placement',c.placement),'openDelay={'+c.delay+'}','closeDelay={150}',flag('defaultOpen',c.open)],markup('PreviewCardTrigger',[],markup('Link',['href="#profile"'],content(label(c,'Profile'))))+'\n'+markup('PreviewCardContent',[],content(c.message||'Profile preview'))),2)+'\n  <p id="profile">Profile destination</p>\n</>'),
  },
  'file-input':{
    studio:true,fields:fileFields,sections:[{label:'Input',keys:['multiple','accept','disabled']}],presets:[{label:'Multiple text files',values:{multiple:true,accept:'.txt'}},{label:'Disabled',values:{disabled:true}}],
    Preview:({config:c,report})=>h(FileInput,{'aria-label':'Choose files',...fileProps(c),style:{maxInlineSize:'100%'},onChange:e=>reportFiles(report,Array.from(e.currentTarget.files??[]))}),
    source:c=>snippet([importLine('FileInput','file-input')],nativeFileSource(c)),
  },
  link:{
    studio:true,fields:[text('label','Link text','Read details')],sections:[{label:'Content',keys:['label']}],presets:[{label:'Descriptive text',values:{label:'View project details'}}],
    Preview:({config:c,report})=>h(Flow,{gap:'sm'},h(Link,{href:'#studio-link-destination',onClick:()=>report?.('onClick',{destination:'local fragment'})},label(c,'Read details')),h(Text,{as:'p',id:'studio-link-destination',variant:'body-sm'},'A local destination.')),
    source:c=>snippet([importLine('Link','link')],'<>'+ '\n'+indent(markup('Link',['href="#details"'],content(label(c,'Read details'))),2)+'\n  <p id="details">A local destination.</p>\n</>'),
  },
});
