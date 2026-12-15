import { useId, useState, type ReactNode } from 'react';
import { tokens } from '@vyrnforge/react';
import { Radio } from '@vyrnforge/react/radio';
import { Alert } from '@vyrnforge/react/alert';
import { Progress } from '@vyrnforge/react/progress';
import { TooltipRoot, TooltipTrigger, TooltipContent } from '@vyrnforge/react/tooltip';
import { Input } from '@vyrnforge/react/input';
import { Select } from '@vyrnforge/react/select';
import { Autocomplete } from '@vyrnforge/react/combobox';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { Textarea } from '@vyrnforge/react/textarea';
import { Loading, LoadingIndicator } from '@vyrnforge/react/loading';
import { AutoGrid, Flow } from '@vyrnforge/react/layout';
import { NumberField } from '@vyrnforge/react/number-field';
import { TextField } from '@vyrnforge/react/text-field';
import { SideNav, SideNavList, SideNavItem, SideNavLink, type SideNavProps } from '@vyrnforge/react/side-nav';
import { Skeleton } from '@vyrnforge/react/skeleton';
import { Button, Fab } from '@vyrnforge/react/button';
import { ToggleButton } from '@vyrnforge/react/toggle-button';
import { Icon } from '@vyrnforge/react/icon';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';
import { homeIcon } from '@vyrnforge/icons/home';
import { folderIcon } from '@vyrnforge/icons/folder';
import { settingsIcon } from '@vyrnforge/icons/settings';
import { Checkbox } from '@vyrnforge/react/checkbox';
import { Rating } from '@vyrnforge/react/rating';
import { Slider } from '@vyrnforge/react/slider';
import { Switch } from '@vyrnforge/react/switch';
import { checkIcon } from '@vyrnforge/icons/check';
import { closeIcon } from '@vyrnforge/icons/close';
import { Text } from '@vyrnforge/react/text';
import { Segment } from './ThemeStudioControls.tsx';
import type { PreviewView } from './preview-model.ts';

function SampleButtons() {
  return <Flow direction="inline" gap="sm" wrap="wrap">
    {(['primary','secondary','ghost'] as const).map(variant => <Button key={variant} type="button" variant={variant}>{variant}</Button>)}
    <Button type="button" disabled>Disabled</Button>
  </Flow>;
}
function ScopedSizeSample() {
  const [size, setSize] = useState('inherit');
  const group = useId();
  const options = [{ value: 'active', label: 'Active' }, { value: 'paused', label: 'Paused' }];
  return <Flow as="section" gap="sm" aria-label="Scoped sizing example">
    <Text as="h4" variant="label-md">Scoped control size</Text>
    <Text as="p" variant="body-sm" tone="secondary">
      Change one scope to size its participating controls. Explicit Medium stays Medium; each control keeps its own geometry. Other control families are not included in this example.
    </Text>
    <Flow as="label" gap="xs">
      Scope size
      <NativeSelect value={size} onChange={event => setSize(event.currentTarget.value)}>
        {[['inherit', 'Automatic'], ['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']].map(([value, label]) =>
          <option key={value} value={value}>{label}</option>)}
      </NativeSelect>
    </Flow>
    <Flow gap="sm" data-vf-control-size={size === 'inherit' ? undefined : size}
      data-vf-docs-scoped-size-specimen="">
      <AutoGrid gap="sm" minItemSize="10rem">
        <Flow as="label" gap="xs">
          Input
          <Input defaultValue="Inherited size" fullWidth />
        </Flow>
        <TextField label="Text field" placeholder="Type here" fullWidth />
        <Select label="Select" options={options} defaultValue="active" fullWidth />
        <Autocomplete label="Autocomplete" options={options} defaultValue="active" fullWidth />
        <Flow as="label" gap="xs">
          Native select
          <NativeSelect defaultValue="active" fullWidth>
            {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </NativeSelect>
        </Flow>
      </AutoGrid>
      <Flow direction="inline" wrap="wrap" gap="sm" align="center">
        <Button type="button">Inherited action</Button>
        <Button type="button" size="md" variant="secondary">Explicit medium</Button>
        <ToggleButton defaultPressed={false}>Toggle</ToggleButton>
      </Flow>
      <Flow direction="inline" wrap="wrap" gap="sm" align="center">
        <Flow as="label" direction="inline" align="center" gap="xs">
          <Checkbox defaultChecked />
          Checkbox
        </Flow>
        <Flow as="label" direction="inline" align="center" gap="xs">
          <Radio name={group} defaultChecked />
          Radio
        </Flow>
        <Switch label="Switch" defaultChecked />
      </Flow>
    </Flow>
  </Flow>;
}
function SampleSizes() {
  const options = [{ value: 'active', label: 'Active' }, { value: 'paused', label: 'Paused' }];
  return <Flow gap="lg">
    <Text as="p" variant="body-sm" tone="secondary">
      Automatic sizes follow preview density when no applicable scope is configured. Explicit sizes retain their nominal geometry. Compare single-line controls; multiline content and indicators have different geometry.
    </Text>
    <ScopedSizeSample />
    {([undefined, 'sm', 'md', 'lg'] as const).map(size => {
      const key = size ?? 'auto';
      const label = { auto: 'Automatic · inherits density', sm: 'Small', md: 'Medium', lg: 'Large' }[key];
      return <Flow key={key} as="section" aria-label={label} data-vf-docs-control-size={key} gap="sm">
      <Text as="h4" variant="label-md">{label}</Text>
      <AutoGrid gap="sm" minItemSize="10rem">
        <TextField label="Text field" {...(size ? { fieldSize: size } : {})} placeholder="Type here" fullWidth />
        <Select label="Select" {...(size ? { fieldSize: size } : {})} options={options} defaultValue="active" fullWidth />
        <Autocomplete label="Autocomplete" {...(size ? { fieldSize: size } : {})} options={options} defaultValue="active" fullWidth />
        <Flow as="label" gap="xs">
          <Text as="span" variant="body-sm">Native select</Text>
          <NativeSelect {...(size ? { fieldSize: size } : {})} defaultValue="active" fullWidth>
            {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </NativeSelect>
        </Flow>
      </AutoGrid>
      <Flow direction="inline" gap="sm" wrap="wrap">
        <Button type="button" {...(size ? { size } : {})}>Apply</Button>
        <Button type="button" variant="secondary" {...(size ? { size } : {})}>Cancel</Button>
      </Flow>
    </Flow>;
    })}
  </Flow>;
}
function SampleSurface({ children, elevation }: { children: ReactNode; elevation?: keyof typeof tokens.shadow }) {
  // Contained surfaces are flat by default. Explicit token swatches in the
  // Elevation scene are diagnostic specimens, not recommended ordinary cards.
  return <Flow gap="md" className="vf-docs-studio-sample-surface"
    style={{ padding: tokens.space.md, boxShadow: elevation ? tokens.shadow[elevation] : 'none', borderRadius: tokens.radius.surface }}>
    {children}
  </Flow>;
}
function SampleSurfaceHierarchy() {
  return <Flow gap="sm" aria-label="Surface hierarchy" data-vf-docs-surface-sample="canvas"
    style={{ background: tokens.color.surfaceCanvas, padding: tokens.space.md, border: '1px solid ' + tokens.color.border, borderRadius: tokens.radius.surface }}>
    <Text as="p" variant="label-md">Application canvas</Text>
    <Flow gap="sm" data-vf-docs-surface-sample="content"
      style={{ background: tokens.color.surface, padding: tokens.space.md, border: '1px solid ' + tokens.color.border, borderRadius: tokens.radius.surface }}>
      <Text as="p" variant="label-md">Content surface</Text>
      <Text as="p" variant="body-sm" tone="secondary">Flat containment for ordinary content.</Text>
      <Flow gap="xs" data-vf-docs-surface-sample="elevated"
        style={{ background: tokens.color.surfaceElevated, padding: tokens.space.sm, border: '1px solid ' + tokens.color.border, borderRadius: tokens.radius.surface, boxShadow: tokens.shadow.md }}>
        <Text as="p" variant="label-md">Elevated surface specimen</Text>
        <Text as="p" variant="body-sm" tone="secondary">Paint and shadow for floating content.</Text>
      </Flow>
    </Flow>
  </Flow>;
}
function SampleTooltip() {
  return <TooltipRoot placement="bottom" openDelay={0}>
    <TooltipTrigger>
      <Button type="button" variant="secondary">Focus or hover for help</Button>
    </TooltipTrigger>
    <TooltipContent arrow>Live themed tooltip</TooltipContent>
  </TooltipRoot>;
}
// Preview route state belongs to this documentation consumer, not SideNav.
export function WorkspaceNavigation({ selected, onSelect, destination, variant = 'subtle', size = 'md', horizontal = true, collapsed = false, bottom = false }: {
  selected: string;
  onSelect: (area: string) => void;
  destination: string;
  variant?: NonNullable<SideNavProps['variant']>;
  size?: NonNullable<SideNavProps['size']>;
  horizontal?: boolean;
  collapsed?: boolean;
  bottom?: boolean;
}) {
  return <SideNav aria-label="Workspace sections" variant={variant} size={size}
    {...(!bottom ? { orientation: horizontal ? 'horizontal' as const : 'vertical' as const } : {})} collapsed={!bottom && collapsed}
    layout={bottom ? 'bottom' : 'standard'}>
    <SideNavList>
      {['Overview', 'Projects', 'Settings'].map((area, index) => {
      const link = <SideNavLink href={'#' + destination} current={selected === area}
        leading={<Icon icon={[homeIcon, folderIcon, settingsIcon][index] ?? homeIcon} />}
        onClick={event => {
          if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          onSelect(area);
        }}>
        {area}
      </SideNavLink>;
      return <SideNavItem key={area}>
        {collapsed && !bottom
        ? <TooltipRoot placement="right" openDelay={0}>
          <TooltipTrigger>{link}</TooltipTrigger>
          <TooltipContent>{area}</TooltipContent>
        </TooltipRoot>
        : link}
      </SideNavItem>;
    })}
    </SideNavList>
  </SideNav>;
}

function NavigationSamples() {
  const id = useId();
  const [selected, setSelected] = useState('Overview');
  const [variant, setVariant] = useState<NonNullable<SideNavProps['variant']>>('subtle');
  const [size, setSize] = useState<NonNullable<SideNavProps['size']>>('md');
  const [horizontal, setHorizontal] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [bottom, setBottom] = useState(false);
  return <Flow gap="md">
    <Segment label="Navigation appearance" value={variant} onChange={setVariant}
      items={(['subtle', 'filled', 'outlined', 'minimal'] as const).map(value => [value, value] as const)} />
    <Segment label="Navigation size" value={size} onChange={setSize}
      items={[['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']]} />
    <label>
      <Checkbox checked={horizontal} disabled={bottom}
        onChange={e => { setHorizontal(e.target.checked); if (e.target.checked) setCollapsed(false); }} />
      {' Horizontal'}
    </label>
    <label>
      <Checkbox checked={collapsed} disabled={horizontal || bottom} onChange={e => setCollapsed(e.target.checked)} />
      {' Collapsed rail'}
    </label>
    <label>
      <Checkbox checked={bottom}
        onChange={e => { setBottom(e.target.checked); if (e.target.checked) setCollapsed(false); }} />
      {' Bottom navigation'}
    </label>
    <div style={{ maxInlineSize: bottom ? '24rem' : horizontal ? '100%' : collapsed ? '4rem' : '15rem' }}>
      <WorkspaceNavigation selected={selected} onSelect={setSelected} destination={id} variant={variant} size={size}
        horizontal={horizontal} collapsed={collapsed} bottom={bottom} />
    </div>
    <Text as="p" id={id} role="status" variant="body-sm">{'Current destination: ' + selected}</Text>
  </Flow>;
}

function ComponentSamples({ component }: { component: string }) {
  const id = useId();
  const variants = ['outlined','filled','underlined'] as const;
  if (component === 'SideNav') return <NavigationSamples />;
  if (component === 'FAB') return <Flow gap="md">
    <Flow direction="inline" wrap="wrap" align="center" gap="sm">
      {(['sm','md','lg'] as const).map(size => <Fab key={size} size={size} aria-label={size + ' bookmark'}>
        <Icon icon={bookmarkIcon} />
      </Fab>)}
    </Flow>
    <Flow direction="inline" wrap="wrap" gap="sm">
      {(['rounded','round','square'] as const).map(shape => <Fab key={shape} shape={shape} aria-label={shape + ' bookmark'}>
        <Icon icon={bookmarkIcon} />
      </Fab>)}
    </Flow>
    <Fab extended variant="secondary">
      <Icon icon={bookmarkIcon} />
      Save bookmark
    </Fab>
    <Flow direction="inline" wrap="wrap" gap="sm">
      {(['neutral','success','danger','warning','info'] as const).map(tone => <Fab key={tone} tone={tone} aria-label={tone + ' action'}>
        <Icon icon={bookmarkIcon} />
      </Fab>)}
    </Flow>
    <Flow direction="inline" gap="sm">
      <Fab loading aria-label="Saving">
        <Icon icon={bookmarkIcon} />
      </Fab>
      <Fab disabled aria-label="Unavailable">
        <Icon icon={bookmarkIcon} />
      </Fab>
    </Flow>
  </Flow>;
  if (component === 'Button') return <Flow gap="md">
    <SampleButtons />
    <Flow direction="inline" wrap="wrap" align="center" gap="sm">
      {(['sm','md','lg'] as const).map(size => <Button key={size} type="button" size={size}>{size}</Button>)}
    </Flow>
  </Flow>;
  if (component === 'Autocomplete') {
    const options = [{ value: 'id', label: 'Indonesia' }, { value: 'sg', label: 'Singapore' }, { value: 'my', label: 'Malaysia' }];
    return <Flow gap="md">
    {variants.map(variant => <Autocomplete key={variant} label={variant + ' autocomplete'} options={options} variant={variant}
      labelPlacement="floating" defaultValue="id" clearable clearLabel="Clear country"
      emptyText="No matching countries" fullWidth />)}
    <Autocomplete label="Multiple countries" options={options} multiple defaultValue={['id', 'sg']}
      removeLabel={label => 'Remove ' + label} fullWidth />
  </Flow>;
  }
  if (component === 'Select' || component === 'NativeSelect') {
    const options = [{ value: 'id', label: 'Indonesia' }, { value: 'sg', label: 'Singapore' }];
    return <Flow gap="md">
    {variants.map(variant => component === 'Select'
      ? <Select key={variant} label={variant + ' selection'} options={options} variant={variant}
      labelPlacement="floating" defaultValue="id" clearable clearLabel="Clear country" fullWidth />
      : <label key={variant} className="vf-docs-studio-field">
      <Text as="span">{variant + ' native selection'}</Text>
      <NativeSelect variant={variant} defaultValue="id" fullWidth>
        {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </NativeSelect>
    </label>)}
  </Flow>;
  }
  if (component === 'Input' || component === 'Textarea') {
    const Field = component === 'Input' ? Input : Textarea;
    return <Flow gap="sm">
    {variants.map(variant => <Flow key={variant} gap="xs">
      <Text as="p" variant="label-md">{variant}</Text>
      <Field aria-label={variant + ' ' + component} variant={variant} placeholder="Enter text"
        {...(component === 'Textarea' ? { rows: 2 } : {})} />
    </Flow>)}
  </Flow>;
  }
  if (component === 'TextField') return <Flow gap="md">
    {variants.map(variant => <TextField key={variant} label={variant + ' field'} variant={variant} description="Supporting text" fullWidth placeholder="Enter text" />)}
    <TextField label="Invalid field" error="Check this value" fullWidth />
    <TextField label="Disabled field" disabled fullWidth />
  </Flow>;
  if (component === 'NumberField') return <Flow gap="md">
    {variants.map(variant => <NumberField key={variant} label={variant + ' field'} variant={variant} description="Supporting text" fullWidth defaultValue={2} min={0} max={100}
      {...(variant === 'outlined' ? { stepControls: 'horizontal' as const, incrementLabel: 'Increase outlined field', decrementLabel: 'Decrease outlined field' } :
        variant === 'filled' ? { stepControls: 'stacked' as const, incrementLabel: 'Increase filled field', decrementLabel: 'Decrease filled field' } : {})} />)}
    <NumberField label="Invalid field" error="Check this value" fullWidth />
    <NumberField label="Disabled field" disabled fullWidth />
  </Flow>;
  if (component === 'Checkbox' || component === 'Radio') {
    const Control = component === 'Checkbox' ? Checkbox : Radio;
    const states = ['Selected','Unselected','Disabled'].map((label, i) => <label key={label} className="vf-docs-studio-check">
    <Control {...(component === 'Radio' ? { name: id, value: label } : {})} defaultChecked={i === 0}
      disabled={i === 2} />
    {label}
  </label>);
    return <Flow as="fieldset" gap="sm">
    <legend>Selection states</legend>
    {states}
  </Flow>;
  }
  if (component === 'Rating') return <Flow gap="sm">
    {(['sm','md','lg'] as const).map(size => <Flow key={size} gap="xs">
      <Text as="span" variant="label-md">{size + ' rating'}</Text>
      <Rating size={size} defaultValue={3} aria-label={size + ' rating'} />
    </Flow>)}
    <Rating defaultValue={3.5} precision={0.5} aria-label="Half-star rating" />
    <Rating value={4.7} readOnly aria-label="Average 4.7 out of 5" />
    <Rating value={2} disabled aria-label="Disabled rating" />
  </Flow>;
  if (component === 'Switch') return <Flow gap="sm" align="start">
    {(['sm','md','lg'] as const).map(size => <Switch key={size} size={size} label={size + ' switch'} defaultChecked={size !== 'sm'} />)}
    <Switch label="Rounded outline" shape="rounded" variant="outlined" defaultChecked />
    <Switch label="Square" shape="square" defaultChecked />
    <Switch label="Artwork"
      thumbArtwork={{ checked: <Icon icon={checkIcon} />, unchecked: <Icon icon={closeIcon} /> }} />
    <Switch label="State labels" trackLabels={{ checked: 'On', unchecked: 'Off' }} defaultChecked />
    <Switch label="Read-only" readOnly defaultChecked />
    <Switch label="Loading" loading defaultChecked />
    <Switch label="Disabled" disabled defaultChecked />
  </Flow>;
  if (component === 'Slider') return <Flow gap="md">
    {(['sm','md','lg'] as const).map(size => <label key={size} className="vf-docs-studio-field">
      <Text as="span">{size + ' slider'}</Text>
      <Slider size={size} min={0} max={100} defaultValue={45}
        {...(size === 'md' ? { marks: [{ value: 0, label: '0' }, { value: 50, label: '50' }, { value: 100, label: '100' }], valueLabelDisplay: 'auto' } : {})} />
    </label>)}
  </Flow>;
  if (component === 'Tooltip') return <Flow gap="sm">
    <SampleTooltip />
    <Text as="p" variant="body-sm">Use the pointer or keyboard to show the overlay.</Text>
  </Flow>;
  if (component === 'Progress') return <Flow gap="md">{[25,60,100].map(value => <Progress key={value} aria-label={'Progress ' + value + '%'} value={value} max={100} />)}</Flow>;
  if (component === 'Skeleton') return <Flow gap="sm">
    {[100,75,45].map(width => <Skeleton key={width} aria-hidden style={{ inlineSize: width + '%', blockSize: '1rem' }} />)}
  </Flow>;
  return <Flow direction="inline" wrap="wrap" gap="md">
    {(['spinner','dots','bars','pulse'] as const).map(variant => <Loading key={variant} aria-label={variant + ' loading'}>
      <LoadingIndicator variant={variant} />
    </Loading>)}
  </Flow>;
}
export function ContextPreview({ view, component }: { view: PreviewView; component: string }) {
  let content: ReactNode;
  if (view === 'components') content = <ComponentSamples key={component} component={component} />;
  else if (view === 'typography') content = <Flow gap="sm">
    <Text as="h4" variant="heading-lg">Workspace heading</Text>
    <Text as="h5" variant="heading-md">Section heading</Text>
    <Text as="p" variant="body-md">The quick brown fox jumps over the lazy dog.</Text>
    <Text as="p" variant="body-sm" tone="secondary">Supporting text and descriptions</Text>
    <TextField label="Display name" placeholder="Alex Morgan" description="Visible to teammates" fullWidth />
    <SampleButtons />
  </Flow>;
  else if (view === 'sizing') content = <SampleSizes />;
  else if (view === 'spacing') content = <SampleSurface>
    <Flow gap="sm">
      <Text as="h4" variant="heading-sm">Account details</Text>
      <TextField label="Name" placeholder="Alex Morgan" fullWidth />
      <TextField label="Email" placeholder="hello@example.com" fullWidth />
    </Flow>
    <Flow gap="lg">
      <Text as="p">Preferences</Text>
      <SampleButtons />
    </Flow>
  </SampleSurface>;
  else if (view === 'shape') content = <SampleSurface>
    <TextField label="Profile name" placeholder="Alex Morgan" fullWidth />
    <SampleButtons />
  </SampleSurface>;
  else if (view === 'elevation') content = <Flow gap="lg">
    <SampleSurfaceHierarchy />
    <SampleSurface>
      <Text as="h4" variant="heading-sm">Ordinary surface</Text>
      <Text as="p">Flat containment with a border.</Text>
    </SampleSurface>
    <Text as="p" variant="body-sm" tone="secondary">Shadow token specimens (not ordinary cards). Elevation belongs to floating layers.</Text>
    {(['sm','md','lg'] as const).map(elevation => <SampleSurface key={elevation} elevation={elevation}>
      <Text as="p" variant="label-md">{'Shadow · ' + elevation}</Text>
    </SampleSurface>)}
    <SampleTooltip />
  </Flow>;
  else if (view === 'motion') content = <Flow gap="md">
    <Text as="p" variant="body-sm">Hover, focus or press controls. Loading respects motion preferences.</Text>
    <SampleButtons />
    <SampleTooltip />
    <ComponentSamples component="Loading" />
  </Flow>;
  else content = <Flow gap="md">
    <SampleSurfaceHierarchy />
    <SampleButtons />
    {(['success','warning','informational','error'] as const).map(severity => <Alert key={severity} severity={severity} heading={severity}>Semantic feedback</Alert>)}
    <ComponentSamples component="Checkbox" />
    <ComponentSamples component="Switch" />
    <ComponentSamples component="Slider" />
  </Flow>;
  const label = view === 'components' ? component + ' showcase' : ({
    colors: 'Semantic colors', typography: 'Type hierarchy', spacing: 'Form and surface spacing',
    sizing: 'Control sizes', shape: 'Surface and control shape', elevation: 'Surface elevation', motion: 'Interactive motion',
  } as Partial<Record<PreviewView, string>>)[view];
  return <Flow gap="md" data-vf-docs-context-preview={view}>
    <Text as="h3" variant="heading-md">{label}</Text>
    {content}
  </Flow>;
}
