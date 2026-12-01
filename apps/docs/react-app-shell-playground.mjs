import { createElement as h, useEffect, useState } from 'react';
import { Text } from '@vyrnforge/react/text';
import { defaultsFor } from './playground-config.mjs';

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

function AppShellPreview({ config, report }) {
  const [Workspace, setWorkspace] = useState(null);
  const [failed, setFailed] = useState(false);
  // The product-owned TSX is loaded only in the browser. SSR/hydration begin
  // with the same placeholder; importing it never mounts an extra root.
  useEffect(() => {
    let active = true;
    import('../../product/components/application-structures/app-shell/examples/adaptive-workspace/workspace.tsx').then(module => {
      if (active) setWorkspace(() => module.AdaptiveWorkspace);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);
  return Workspace ? h(Workspace, { options: config, embedded:true, report }) :
    h(Text, { role:failed?'alert':'status' }, failed ? 'Unable to load the workspace preview. Open the full example below.' : 'Loading workspace preview…');
}

export function makeAppShellPlayground(example) {
  const marker = /export const workspaceDefaults: WorkspaceOptions = \{[\s\S]*?\n\};/;
  if (!marker.test(example.source)) throw new Error('AppShell source defaults missing');
  const declared = JSON.parse(example.source.match(marker)[0].replace('export const workspaceDefaults: WorkspaceOptions = ', '').slice(0,-1));
  if (JSON.stringify(declared) !== JSON.stringify(defaultsFor(appShellFields))) {
    // Field order is presentation, not part of the public example configuration.
    const defaults = defaultsFor(appShellFields);
    if (Object.keys(declared).length !== Object.keys(defaults).length || Object.keys(defaults).some(key => defaults[key] !== declared[key])) throw new Error('AppShell Studio defaults differ from example');
  }
  return {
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
    Preview:AppShellPreview,
    source: config => example.source.replace(marker, 'export const workspaceDefaults: WorkspaceOptions = ' + JSON.stringify(config,null,2) + ';'),
    companionSource:example.styleSource,
  };
}
