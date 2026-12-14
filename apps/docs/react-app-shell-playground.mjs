import { createElement as h, useEffect, useState } from 'react';
import { Text } from '@vyrnforge/react/text';
import { bindStudioConfiguration, defaultsFor } from './playground-config.mjs';
import { resolveStudioConfiguration } from '../../tooling/docs/studio-configuration.mjs';
import appShellStudio from '../../product/components/application-structures/app-shell/docs/studio.json' with { type: 'json' };

const appShellConfiguration = bindStudioConfiguration(resolveStudioConfiguration(appShellStudio.configuration), {
  headerLabel: { available: c => c.header },
  footerLabel: { available: c => c.footer },
  mobileBelow: { available: c => ['adaptive','rail','compact'].includes(c.navigation) },
  expandedFrom: { available: c => c.navigation === 'adaptive' },
});
export const appShellFields = appShellConfiguration.fields;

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
    studio:true, compactPresets:true, reportsValueChanges:true, canvas:'wide', ...appShellConfiguration,
    Preview:AppShellPreview,
    source: config => example.source.replace(marker, 'export const workspaceDefaults: WorkspaceOptions = ' + JSON.stringify(config,null,2) + ';'),
    companionSource:example.styleSource,
  };
}
