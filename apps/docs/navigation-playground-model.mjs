// Documentation-only configuration; rendering and source serialization belong to each port.
const choice = (key, label, value, options, description) => ({ kind:'choice', key, label, default:value,
  options: options.map(option => ({ value:option, label:option })), description });
const boolean = (key, label, value, description) => ({ kind:'boolean', key, label, default:value, description });
const text = (key, label, value) => ({ kind:'text', key, label, default:value });
const number = (key, label, value, min, max) => ({ kind:'number', key, label, default:value, min, max, step:1 });
export const appShellFields = [
  choice('navigation','Navigation preference','adaptive',['adaptive','rail','compact','bottom','drawer','none'],'An expanded or compact rail still adapts to mobile when space is insufficient.'),
  choice('railSide','Navigation side','start',['start','end']),
  boolean('header','Show header',true),
  { ...text('headerLabel','Header text','Workspace'), available: c => c.header },
  boolean('footer','Show footer status',true,'Primary bottom navigation stays available independently of status text.'),
  { ...text('footerLabel','Footer text','Workspace status · Drafts remain in this example.'), available: c => c.footer },
  choice('scroll','Workspace scrolling','bounded',['bounded','flow'],'A bounded shell keeps its chrome in place; flow scrolls with the page.'),
  choice('railWidth','Rail width','14rem',['12rem','14rem','16rem','18rem','20rem']),
  choice('gap','Region gap','1rem',['0','0.5rem','0.75rem','1rem','1.5rem']),
  choice('gutter','Body padding','1rem',['0','0.5rem','0.75rem','1rem','1.5rem']),
  choice('contentWidth','Body max width','100%',['100%','48rem','64rem','80rem']),
  { ...number('mobileBelow','Mobile below (rem)',38,28,44), available: c => ['adaptive','rail','compact'].includes(c.navigation) },
  { ...number('expandedFrom','Expanded from (rem)',56,48,70), available: c => c.navigation === 'adaptive' },
];

export const appShellStudioModel = {
  studio:true, canvas:'wide', fields:appShellFields,
    sections:[
      { label:'Layout', keys:['navigation','railSide','scroll','contentWidth'] },
      { label:'Header & footer', keys:['header','headerLabel','footer','footerLabel'] },
      { label:'Spacing & sizing', keys:['railWidth','gap','gutter'] },
      { label:'Responsive', keys:['mobileBelow','expandedFrom'] },
    ],
    presets:[
      { label:'Adaptive workspace', values:{} },
      { label:'Compact rail', values:{navigation:'compact'} },
      { label:'Bottom navigation', values:{navigation:'bottom'} },
      { label:'Drawer navigation', values:{navigation:'drawer'} },
      { label:'Content only', values:{navigation:'none',header:false,footer:false,scroll:'flow'} },
      { label:'End rail', values:{railSide:'end'} },
    ],
};

const bool = (key, label) => ({ kind: 'boolean', key, label, default: false });
export const sideNavStudioModel = {
  studio: true,
  sections: [{ label: 'Appearance', keys: ['variant','size','layout','orientation','artwork','collapsed'] }, { label: 'Navigation', keys: ['current'] }],
  presets: [{ label: 'Collapsed rail', values: { collapsed: true } }, { label: 'Horizontal navigation', values: { orientation: 'horizontal' } }, { label: 'Bottom navigation', values: { layout: 'bottom' } }],
  fields: [
    choice('variant', 'Variant', 'subtle', ['subtle', 'filled', 'outlined', 'minimal']),
    choice('size', 'Size', 'md', ['sm', 'md', 'lg']),
    choice('layout', 'Layout', 'standard', ['standard', 'bottom']),
    { ...choice('orientation', 'Orientation', 'vertical', ['vertical', 'horizontal']), available: config => config.layout !== 'bottom', hideWhenUnavailable: true },
    choice('current', 'Current destination', 'overview', ['overview', 'projects', 'settings']),
    { ...bool('artwork', 'Leading icons'), default: true },
    { ...bool('collapsed', 'Collapsed rail'), available: config => config.layout !== 'bottom' && config.artwork && config.orientation === 'vertical', hideWhenUnavailable: true },
  ],
};
