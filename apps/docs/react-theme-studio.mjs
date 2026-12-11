import { createElement as h, useId, useState } from 'react';
import { Radio } from '@vyrnforge/react/radio';
import { Alert } from '@vyrnforge/react/alert';
import { Progress } from '@vyrnforge/react/progress';
import { TooltipRoot, TooltipTrigger, TooltipContent } from '@vyrnforge/react/tooltip';
import { tokens } from '@vyrnforge/react';
import { Input } from '@vyrnforge/react/input';
import { Select } from '@vyrnforge/react/select';
import { Autocomplete } from '@vyrnforge/react/combobox';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { Textarea } from '@vyrnforge/react/textarea';
import { Loading, LoadingIndicator } from '@vyrnforge/react/loading';
import { DraftPreviewScope } from './src/react/shared/preview/DraftPreviewScope.tsx';
import { AutoGrid, Flow } from '@vyrnforge/react/layout';
import { NumberField } from '@vyrnforge/react/number-field';
import { TextField } from '@vyrnforge/react/text-field';
import { SideNav, SideNavList, SideNavItem, SideNavLink } from '@vyrnforge/react/side-nav';
import { Skeleton } from '@vyrnforge/react/skeleton';
import { Button, Fab } from '@vyrnforge/react/button';
import { ToggleButton } from '@vyrnforge/react/toggle-button';
import { Icon } from '@vyrnforge/react/icon';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';
import { homeIcon } from '@vyrnforge/icons/home';
import { folderIcon } from '@vyrnforge/icons/folder';
import { settingsIcon } from '@vyrnforge/icons/settings';
import { ColorPickerRoot, ColorPickerInput, ColorPickerTextInput, ColorPickerSwatch } from '@vyrnforge/react/color-picker';
import { SegmentedControlRoot, SegmentedControlItem } from '@vyrnforge/react/segmented-control';
import { Checkbox } from '@vyrnforge/react/checkbox';
import { Rating } from '@vyrnforge/react/rating';
import { Slider } from '@vyrnforge/react/slider';
import { Switch } from '@vyrnforge/react/switch';
import { checkIcon } from '@vyrnforge/icons/check';
import { closeIcon } from '@vyrnforge/icons/close';
import { Text } from '@vyrnforge/react/text';

export function Segment({ label, value, onChange, items, testId }) {
  return h(SegmentedControlRoot, { 'aria-label': label, value, onValueChange: onChange,
    'data-vf-docs-studio-segment': testId },
    ...items.map(([id, title]) => h(SegmentedControlItem, { key: id, value: id }, title)));
}
export function Picker({ value, onValueChange, label, testId }) {
  return h(ColorPickerRoot, { value, onValueChange, className: 'vf-docs-studio-picker',
    'data-vf-docs-studio-picker': testId },
    h(ColorPickerInput, { 'aria-label': 'Choose ' + label }),
    h(ColorPickerTextInput, { 'aria-label': label, spellCheck: false }),
    h(ColorPickerSwatch, null));
}
export function PreviewScene({ theme, view, component = 'Button', direction = 'ltr', density = 'comfortable', viewport = 'auto' }) {
  const [feedback, setFeedback] = useState('');
  const [email, setEmail] = useState('hello@example.com');
  const [optedIn, setOptedIn] = useState(true);
  const [amount, setAmount] = useState(72);
  const radioGroup = useId();
  const [selectedArea, setSelectedArea] = useState('Overview');
  const [delivery, setDelivery] = useState('email');
  return h(DraftPreviewScope, { as: 'section', theme, style: viewport === 'mobile' ? { maxInlineSize: '320px', inlineSize: '100%', justifySelf: 'center' } : undefined,
    dir: direction, 'data-vf-density': density,
    className: 'vf-docs-studio-scene', 'aria-label': theme.appearance + ' theme preview',
    'data-vf-docs-theme-preview': theme.appearance },
    h('div', { className: 'vf-docs-studio-scene-header' },
      h('span', { className: 'vf-docs-studio-scene-mark', 'aria-hidden': 'true' }, 'V'),
      h(Text, { as: 'strong', variant: 'label-md' }, 'VyrnForge'),
      h(Text, { as: 'span', className: 'vf-docs-studio-scene-meta' }, theme.appearance + ' appearance')),
    ['colors','typography','spacing','sizing','shape','elevation','motion','components'].includes(view)
      ? h(ContextPreview, { view, component })
      : view === 'dashboard'
      ? h('div', { className: 'vf-docs-studio-scene-body' },
          h(WorkspaceNavigation, { selected: selectedArea, onSelect: setSelectedArea, destination: radioGroup + '-workspace' }),
          h(Text, { as: 'p', variant: 'body-sm', tone: 'secondary' }, selectedArea + ' / This month'),
          h(Text, { as: 'h3', variant: 'heading-md', id: radioGroup + '-workspace' }, 'Design with confidence'),
          h(Text, { as: 'p', tone: 'secondary' },
            'The same tokens style actions, surfaces, text and focus states.'),
          h('div', { className: 'vf-docs-studio-stats' },
            h('div', { className: 'vf-docs-studio-stat' },
              h(Text, { as: 'span', variant: 'body-sm', tone: 'secondary' }, 'Projects'),
              h(Text, { as: 'strong', variant: 'heading-md' }, '24'),
              h(Text, { as: 'span', className: 'vf-docs-studio-stat-accent' }, '+12.8% this month')),
            h('div', { className: 'vf-docs-studio-stat' },
              h(Text, { as: 'span', variant: 'body-sm', tone: 'secondary' }, 'Completed'),
              h(Text, { as: 'strong', variant: 'heading-md' }, '86%'),
              h(Text, { as: 'span', variant: 'body-sm', tone: 'secondary' }, 'On schedule'))),
          h('div', { className: 'vf-docs-studio-inline-actions' },
            h(Button, { type: 'button', variant: 'primary',
              onClick: () => setFeedback('Primary preview action activated') }, 'Save changes'),
            h(Button, { type: 'button', variant: 'secondary',
              onClick: () => setFeedback('Secondary preview action activated') }, 'Secondary action'),
            h(Button, { type: 'button', variant: 'ghost',
              onClick: () => setFeedback('Ghost preview action activated') }, 'More')))
      : view === 'feedback' ? h('div', { className: 'vf-docs-studio-scene-body' },
          h(Text, { as: 'h3', variant: 'heading-md' }, 'Activity and status'),
          h(Alert, { severity: 'success', heading: 'Changes saved' }, 'Your workspace is up to date.'),
          h(Alert, { severity: 'error', heading: 'Could not save' }, 'Check your connection and try again.'),
          h(Progress, { 'aria-label': 'Upload progress', value: amount, max: 100 }),
          h(Skeleton, { 'aria-hidden': true, style: { blockSize: '1rem', inlineSize: '60%' } }),
          h(TooltipRoot, { placement: 'bottom' }, h(TooltipTrigger, null, h(Button, { type: 'button', variant: 'secondary' }, 'More information')), h(TooltipContent, null, 'A themed overlay.')),
          h(Button, { type: 'button', disabled: true }, 'Unavailable action'))
      : h('div', { className: 'vf-docs-studio-scene-body' },
          h(Text, { as: 'h3', variant: 'heading-md' }, 'Account preferences'),
          h(Text, { as: 'p', tone: 'secondary' },
            'A real input, checkbox and slider in the current theme.'),
          h(Rating, { defaultValue: 3.5, precision: 0.5, 'aria-label': 'Product rating' }),
          h(TextField, { label: 'Contact email', type: 'email', value: email, onChange: e => setEmail(e.target.value), description: 'Used for notifications', fullWidth: true }),
          h(NumberField, { label: 'Quantity', defaultValue: 2, min: 0, max: 100, stepControls: 'horizontal', incrementLabel: 'Increase quantity', decrementLabel: 'Decrease quantity', fullWidth: true }),
          h('label', { className: 'vf-docs-studio-check' },
            h(Checkbox, { checked: optedIn, onChange: (e) => setOptedIn(e.target.checked) }),
            h(Text, { as: 'span' }, 'Send product updates')),
          h('fieldset', null, h('legend', null, 'Delivery method'), ...['email','sms'].map(method => h('label', { key: method, className: 'vf-docs-studio-check' }, h(Radio, { name: radioGroup, value: method, checked: delivery === method, onChange: () => setDelivery(method) }), method === 'email' ? 'Email' : 'SMS'))),
          h('label', { className: 'vf-docs-studio-field' },
            h(Text, { as: 'span' }, 'Preview amount: ' + amount + '%'),
            h(Slider, { min: 0, max: 100, step: 1, value: amount,
              onChange: (e) => setAmount(Number(e.target.value)) })),
          h('div', { className: 'vf-docs-studio-inline-actions' },
            h(Button, { type: 'button', variant: 'primary',
              onClick: () => setFeedback('Preferences saved in preview') }, 'Save changes'),
            h(Button, { type: 'button', variant: 'secondary',
              onClick: () => { setEmail('hello@example.com'); setOptedIn(true); setAmount(72); setDelivery('email');
                setFeedback('Preview fields reset'); } }, 'Reset fields'))),
    h(Text, { as: 'p', role: 'status', 'aria-live': 'polite',
      'data-vf-docs-preview-feedback': '', className: 'vf-docs-studio-scene-status' }, feedback));
}



function SampleButtons() {
  return h(Flow, { direction: 'inline', gap: 'sm', wrap: 'wrap' },
    ...['primary','secondary','ghost'].map(variant => h(Button, { key: variant, type: 'button', variant }, variant)),
    h(Button, { type: 'button', disabled: true }, 'Disabled'));
}
function ScopedSizeSample() {
  const [size, setSize] = useState('inherit');
  const group = useId();
  const options = [{ value: 'active', label: 'Active' }, { value: 'paused', label: 'Paused' }];
  return h(Flow, { as: 'section', gap: 'sm', 'aria-label': 'Scoped sizing example' },
    h(Text, { as: 'h4', variant: 'label-md' }, 'Scoped control size'),
    h(Text, { as: 'p', variant: 'body-sm', tone: 'secondary' },
      'Change one scope to size its participating controls. Explicit Medium stays Medium; each control keeps its own geometry. Other control families are not included in this example.'),
    h(Flow, { as: 'label', gap: 'xs' }, 'Scope size',
      h(NativeSelect, { value: size, onChange: event => setSize(event.currentTarget.value) },
        ...[['inherit', 'Automatic'], ['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']].map(([value, label]) =>
          h('option', { key: value, value }, label)))),
    h(Flow, { gap: 'sm', 'data-vf-control-size': size === 'inherit' ? undefined : size,
      'data-vf-docs-scoped-size-specimen': '' },
      h(AutoGrid, { gap: 'sm', minItemSize: '10rem' },
        h(Flow, { as: 'label', gap: 'xs' }, 'Input', h(Input, { defaultValue: 'Inherited size', fullWidth: true })),
        h(TextField, { label: 'Text field', placeholder: 'Type here', fullWidth: true }),
        h(Select, { label: 'Select', options, defaultValue: 'active', fullWidth: true }),
        h(Autocomplete, { label: 'Autocomplete', options, defaultValue: 'active', fullWidth: true }),
        h(Flow, { as: 'label', gap: 'xs' }, 'Native select',
          h(NativeSelect, { defaultValue: 'active', fullWidth: true },
            ...options.map(option => h('option', { key: option.value, value: option.value }, option.label))))),
      h(Flow, { direction: 'inline', wrap: 'wrap', gap: 'sm', align: 'center' },
        h(Button, { type: 'button' }, 'Inherited action'),
        h(Button, { type: 'button', size: 'md', variant: 'secondary' }, 'Explicit medium'),
        h(ToggleButton, { defaultPressed: false }, 'Toggle')),
      h(Flow, { direction: 'inline', wrap: 'wrap', gap: 'sm', align: 'center' },
        h(Flow, { as: 'label', direction: 'inline', align: 'center', gap: 'xs' }, h(Checkbox, { defaultChecked: true }), 'Checkbox'),
        h(Flow, { as: 'label', direction: 'inline', align: 'center', gap: 'xs' }, h(Radio, { name: group, defaultChecked: true }), 'Radio'),
        h(Switch, { label: 'Switch', defaultChecked: true }))));
}
function SampleSizes() {
  const options = [{ value: 'active', label: 'Active' }, { value: 'paused', label: 'Paused' }];
  return h(Flow, { gap: 'lg' },
    h(Text, { as: 'p', variant: 'body-sm', tone: 'secondary' },
      'Automatic sizes follow preview density when no applicable scope is configured. Explicit sizes retain their nominal geometry. Compare single-line controls; multiline content and indicators have different geometry.'),
    h(ScopedSizeSample),
    ...[undefined, 'sm', 'md', 'lg'].map(size => {
      const key = size ?? 'auto';
      const label = { auto: 'Automatic · inherits density', sm: 'Small', md: 'Medium', lg: 'Large' }[key];
      return h(Flow, { key, as: 'section', 'aria-label': label, 'data-vf-docs-control-size': key, gap: 'sm' },
        h(Text, { as: 'h4', variant: 'label-md' }, label),
        h(AutoGrid, { gap: 'sm', minItemSize: '10rem' },
          h(TextField, { label: 'Text field', fieldSize: size, placeholder: 'Type here', fullWidth: true }),
          h(Select, { label: 'Select', fieldSize: size, options, defaultValue: 'active', fullWidth: true }),
          h(Autocomplete, { label: 'Autocomplete', fieldSize: size, options, defaultValue: 'active', fullWidth: true }),
          h(Flow, { as: 'label', gap: 'xs' }, h(Text, { as: 'span', variant: 'body-sm' }, 'Native select'),
            h(NativeSelect, { fieldSize: size, defaultValue: 'active', fullWidth: true },
              ...options.map(option => h('option', { key: option.value, value: option.value }, option.label))))),
        h(Flow, { direction: 'inline', gap: 'sm', wrap: 'wrap' },
          h(Button, { type: 'button', size }, 'Apply'),
          h(Button, { type: 'button', variant: 'secondary', size }, 'Cancel')));
    }));
}
function SampleSurface({ children, elevation }) {
  // Contained surfaces are flat by default. Explicit token swatches in the
  // Elevation scene are diagnostic specimens, not recommended ordinary cards.
  return h(Flow, { gap: 'md', className: 'vf-docs-studio-sample-surface',
    style: { padding: tokens.space.md, boxShadow: elevation ? tokens.shadow[elevation] : 'none', borderRadius: tokens.radius.surface } }, children);
}
function SampleTooltip() {
  return h(TooltipRoot, { placement: 'bottom', openDelay: 0 },
    h(TooltipTrigger, null, h(Button, { type: 'button', variant: 'secondary' }, 'Focus or hover for help')),
    h(TooltipContent, { arrow: true }, 'Live themed tooltip'));
}
// Preview route state belongs to this documentation consumer, not SideNav.
function WorkspaceNavigation({ selected, onSelect, destination, variant = 'subtle', size = 'md', horizontal = true, collapsed = false, bottom = false }) {
  return h(SideNav, { 'aria-label': 'Workspace sections', variant, size,
    orientation: bottom ? undefined : horizontal ? 'horizontal' : 'vertical', collapsed: !bottom && collapsed, layout: bottom ? 'bottom' : 'standard' },
    h(SideNavList, null, ...['Overview', 'Projects', 'Settings'].map((area, index) => {
      const link = h(SideNavLink, { href: '#' + destination, current: selected === area,
        leading: h(Icon, { icon: [homeIcon, folderIcon, settingsIcon][index] }),
        onClick: event => {
          if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          onSelect(area);
        } }, area);
      return h(SideNavItem, { key: area }, collapsed && !bottom
        ? h(TooltipRoot, { placement: 'right', openDelay: 0 }, h(TooltipTrigger, null, link), h(TooltipContent, null, area))
        : link);
    })));
}

function NavigationSamples() {
  const id = useId();
  const [selected, setSelected] = useState('Overview');
  const [variant, setVariant] = useState('subtle');
  const [size, setSize] = useState('md');
  const [horizontal, setHorizontal] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [bottom, setBottom] = useState(false);
  return h(Flow, { gap: 'md' },
    h(Segment, { label: 'Navigation appearance', value: variant, onChange: setVariant,
      items: ['subtle', 'filled', 'outlined', 'minimal'].map(value => [value, value]) }),
    h(Segment, { label: 'Navigation size', value: size, onChange: setSize, items: [['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']] }),
    h('label', null, h(Checkbox, { checked: horizontal, disabled: bottom, onChange: e => { setHorizontal(e.target.checked); if (e.target.checked) setCollapsed(false); } }), ' Horizontal'),
    h('label', null, h(Checkbox, { checked: collapsed, disabled: horizontal || bottom, onChange: e => setCollapsed(e.target.checked) }), ' Collapsed rail'),
    h('label', null, h(Checkbox, { checked: bottom, onChange: e => { setBottom(e.target.checked); if (e.target.checked) setCollapsed(false); } }), ' Bottom navigation'),
    h('div', { style: { maxInlineSize: bottom ? '24rem' : horizontal ? '100%' : collapsed ? '4rem' : '15rem' } },
      h(WorkspaceNavigation, { selected, onSelect: setSelected, destination: id, variant, size, horizontal, collapsed, bottom })),
    h(Text, { as: 'p', id, role: 'status', variant: 'body-sm' }, 'Current destination: ' + selected));
}

function ComponentSamples({ component }) {
  const id = useId();
  const variants = ['outlined','filled','underlined'];
  if (component === 'SideNav') return h(NavigationSamples);
  if (component === 'FAB') return h(Flow, { gap: 'md' },
    h(Flow, { direction: 'inline', wrap: 'wrap', align: 'center', gap: 'sm' },
      ...['sm','md','lg'].map(size => h(Fab, { key: size, size, 'aria-label': size + ' bookmark' }, h(Icon, { icon: bookmarkIcon })))),
    h(Flow, { direction: 'inline', wrap: 'wrap', gap: 'sm' },
      ...['rounded','round','square'].map(shape => h(Fab, { key: shape, shape, 'aria-label': shape + ' bookmark' }, h(Icon, { icon: bookmarkIcon })))),
    h(Fab, { extended: true, variant: 'secondary' }, h(Icon, { icon: bookmarkIcon }), 'Save bookmark'),
    h(Flow, { direction: 'inline', wrap: 'wrap', gap: 'sm' },
      ...['neutral','success','danger','warning','info'].map(tone => h(Fab, { key: tone, tone, 'aria-label': tone + ' action' }, h(Icon, { icon: bookmarkIcon })))),
    h(Flow, { direction: 'inline', gap: 'sm' },
      h(Fab, { loading: true, 'aria-label': 'Saving' }, h(Icon, { icon: bookmarkIcon })),
      h(Fab, { disabled: true, 'aria-label': 'Unavailable' }, h(Icon, { icon: bookmarkIcon }))));
  if (component === 'Button') return h(Flow, { gap: 'md' }, h(SampleButtons),
    h(Flow, { direction: 'inline', wrap: 'wrap', align: 'center', gap: 'sm' }, ...['sm','md','lg'].map(size => h(Button, { key: size, type: 'button', size }, size))));
  if (component === 'Autocomplete') {
    const options = [{ value: 'id', label: 'Indonesia' }, { value: 'sg', label: 'Singapore' }, { value: 'my', label: 'Malaysia' }];
    return h(Flow, { gap: 'md' },
      ...variants.map(variant => h(Autocomplete, { key: variant, label: variant + ' autocomplete',
        options, variant, labelPlacement: 'floating', defaultValue: 'id', clearable: true,
        clearLabel: 'Clear country', emptyText: 'No matching countries', fullWidth: true })),
      h(Autocomplete, { label: 'Multiple countries', options, multiple: true, defaultValue: ['id', 'sg'],
        removeLabel: label => 'Remove ' + label, fullWidth: true }));
  }
  if (component === 'Select' || component === 'NativeSelect') {
    const options = [{ value: 'id', label: 'Indonesia' }, { value: 'sg', label: 'Singapore' }];
    return h(Flow, { gap: 'md' }, ...variants.map(variant => component === 'Select'
      ? h(Select, { key: variant, label: variant + ' selection', options, variant, labelPlacement: 'floating', defaultValue: 'id', clearable: true, clearLabel: 'Clear country', fullWidth: true })
      : h('label', { key: variant, className: 'vf-docs-studio-field' }, h(Text, { as: 'span' }, variant + ' native selection'),
          h(NativeSelect, { variant, defaultValue: 'id', fullWidth: true }, ...options.map(option => h('option', { key: option.value, value: option.value }, option.label))))));
  }
  if (component === 'Input' || component === 'Textarea') {
    const Field = component === 'Input' ? Input : Textarea;
    return h(Flow, { gap: 'sm' }, ...variants.map(variant => h(Flow, { key: variant, gap: 'xs' },
      h(Text, { as: 'p', variant: 'label-md' }, variant),
      h(Field, { 'aria-label': variant + ' ' + component, variant, placeholder: 'Enter text', ...(component === 'Textarea' ? { rows: 2 } : {}) }))));
  }
  if (component === 'TextField' || component === 'NumberField') {
    const Field = component === 'TextField' ? TextField : NumberField;
    return h(Flow, { gap: 'md' }, ...variants.map(variant =>
      h(Field, { key: variant, label: variant + ' field', variant, description: 'Supporting text', fullWidth: true,
        ...(component === 'NumberField' ? { defaultValue: 2, min: 0, max: 100,
          ...(variant === 'outlined' ? { stepControls: 'horizontal', incrementLabel: 'Increase outlined field', decrementLabel: 'Decrease outlined field' } :
            variant === 'filled' ? { stepControls: 'stacked', incrementLabel: 'Increase filled field', decrementLabel: 'Decrease filled field' } : {}) } : { placeholder: 'Enter text' }) })),
      h(Field, { label: 'Invalid field', error: 'Check this value', fullWidth: true }), h(Field, { label: 'Disabled field', disabled: true, fullWidth: true }));
  }
  if (component === 'Checkbox' || component === 'Radio') {
    const Control = component === 'Checkbox' ? Checkbox : Radio;
    const states = ['Selected','Unselected','Disabled'].map((label, i) => h('label', { key: label, className: 'vf-docs-studio-check' },
      h(Control, { ...(component === 'Radio' ? { name: id, value: label } : {}), defaultChecked: i === 0, disabled: i === 2 }), label));
    return h(Flow, { as: 'fieldset', gap: 'sm' }, h('legend', null, 'Selection states'), ...states);
  }
  if (component === 'Rating') return h(Flow, { gap: 'sm' },
    ...['sm','md','lg'].map(size => h(Flow, { key: size, gap: 'xs' }, h(Text, { as: 'span', variant: 'label-md' }, size + ' rating'), h(Rating, { size, defaultValue: 3, 'aria-label': size + ' rating' }))),
    h(Rating, { defaultValue: 3.5, precision: 0.5, 'aria-label': 'Half-star rating' }),
    h(Rating, { value: 4.7, readOnly: true, 'aria-label': 'Average 4.7 out of 5' }),
    h(Rating, { value: 2, disabled: true, 'aria-label': 'Disabled rating' }));
  if (component === 'Switch') return h(Flow, { gap: 'sm', align: 'start' },
    ...['sm','md','lg'].map(size => h(Switch, { key: size, size, label: size + ' switch', defaultChecked: size !== 'sm' })),
    h(Switch, { label: 'Rounded outline', shape: 'rounded', variant: 'outlined', defaultChecked: true }),
    h(Switch, { label: 'Square', shape: 'square', defaultChecked: true }),
    h(Switch, { label: 'Artwork', thumbArtwork: { checked: h(Icon, { icon: checkIcon }), unchecked: h(Icon, { icon: closeIcon }) } }),
    h(Switch, { label: 'State labels', trackLabels: { checked: 'On', unchecked: 'Off' }, defaultChecked: true }),
    h(Switch, { label: 'Read-only', readOnly: true, defaultChecked: true }),
    h(Switch, { label: 'Loading', loading: true, defaultChecked: true }),
    h(Switch, { label: 'Disabled', disabled: true, defaultChecked: true }));
  if (component === 'Slider') return h(Flow, { gap: 'md' }, ...['sm','md','lg'].map(size => h('label', { key: size, className: 'vf-docs-studio-field' },
    h(Text, { as: 'span' }, size + ' slider'), h(Slider, { size, min: 0, max: 100, defaultValue: 45,
      ...(size === 'md' ? { marks: [{ value: 0, label: '0' }, { value: 50, label: '50' }, { value: 100, label: '100' }], valueLabelDisplay: 'auto' } : {}) }))));
  if (component === 'Tooltip') return h(Flow, { gap: 'sm' }, h(SampleTooltip), h(Text, { as: 'p', variant: 'body-sm' }, 'Use the pointer or keyboard to show the overlay.'));
  if (component === 'Progress') return h(Flow, { gap: 'md' }, ...[25,60,100].map(value => h(Progress, { key: value, 'aria-label': 'Progress ' + value + '%', value, max: 100 })));
  if (component === 'Skeleton') return h(Flow, { gap: 'sm' },
    ...[100,75,45].map(width => h(Skeleton, { key: width, 'aria-hidden': true, style: { inlineSize: width + '%', blockSize: '1rem' } })),
    h(Skeleton, { shape: 'block', animation: 'pulse' }), h(Skeleton, { shape: 'circle', animation: 'none' }));
  return h(Flow, { direction: 'inline', wrap: 'wrap', gap: 'md' }, ...['spinner','dots','bars','pulse'].map(variant => h(Loading, { key: variant, 'aria-label': variant + ' loading' }, h(LoadingIndicator, { variant }))));
}
function ContextPreview({ view, component }) {
  let content;
  if (view === 'components') content = h(ComponentSamples, { key: component, component });
  else if (view === 'typography') content = h(Flow, { gap: 'sm' },
    h(Text, { as: 'h4', variant: 'heading-lg' }, 'Workspace heading'),
    h(Text, { as: 'h5', variant: 'heading-md' }, 'Section heading'),
    h(Text, { as: 'p', variant: 'body-md' }, 'The quick brown fox jumps over the lazy dog.'),
    h(Text, { as: 'p', variant: 'body-sm', tone: 'secondary' }, 'Supporting text and descriptions'),
    h(TextField, { label: 'Display name', placeholder: 'Alex Morgan', description: 'Visible to teammates', fullWidth: true }), h(SampleButtons));
  else if (view === 'sizing') content = h(SampleSizes);
  else if (view === 'spacing') content = h(SampleSurface, null,
    h(Flow, { gap: 'sm' }, h(Text, { as: 'h4', variant: 'heading-sm' }, 'Account details'),
      h(TextField, { label: 'Name', placeholder: 'Alex Morgan', fullWidth: true }), h(TextField, { label: 'Email', placeholder: 'hello@example.com', fullWidth: true })),
    h(Flow, { gap: 'lg' }, h(Text, { as: 'p' }, 'Preferences'), h(SampleButtons)));
  else if (view === 'shape') content = h(SampleSurface, null, h(TextField, { label: 'Profile name', placeholder: 'Alex Morgan', fullWidth: true }), h(SampleButtons));
  else if (view === 'elevation') content = h(Flow, { gap: 'lg' },
    h(SampleSurface, null, h(Text, { as: 'h4', variant: 'heading-sm' }, 'Ordinary surface'), h(Text, { as: 'p' }, 'Flat containment with a border.')),
    h(Text, { as: 'p', variant: 'body-sm', tone: 'secondary' }, 'Shadow token specimens (not ordinary cards). Elevation belongs to floating layers.'),
    ...['sm','md','lg'].map(elevation => h(SampleSurface, { key: elevation, elevation }, h(Text, { as: 'p', variant: 'label-md' }, 'Shadow · ' + elevation))),
    h(SampleTooltip));
  else if (view === 'motion') content = h(Flow, { gap: 'md' }, h(Text, { as: 'p', variant: 'body-sm' }, 'Hover, focus or press controls. Loading respects motion preferences.'),
    h(SampleButtons), h(SampleTooltip), h(ComponentSamples, { component: 'Loading' }));
  else content = h(Flow, { gap: 'md' }, h(SampleButtons),
    ...['success','warning','info','error'].map(severity => h(Alert, { key: severity, severity, heading: severity }, 'Semantic feedback')),
    h(ComponentSamples, { component: 'Checkbox' }), h(ComponentSamples, { component: 'Switch' }), h(ComponentSamples, { component: 'Slider' }));
  const label = view === 'components' ? component + ' showcase' : ({
    colors: 'Semantic colors', typography: 'Type hierarchy', spacing: 'Form and surface spacing',
    sizing: 'Control sizes', shape: 'Surface and control shape', elevation: 'Surface elevation', motion: 'Interactive motion',
  })[view];
  return h(Flow, { gap: 'md', 'data-vf-docs-context-preview': view }, h(Text, { as: 'h3', variant: 'heading-md' }, label), content);
}
