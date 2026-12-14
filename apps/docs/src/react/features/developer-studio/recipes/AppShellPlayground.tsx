import { useEffect, useState } from 'react';
import { Text } from '@vyrnforge/react/text';
import { bindStudioConfiguration, defaultsFor } from '../../../../../playground-config.mjs';
import type { Configuration } from '../../../../../playground-config.mjs';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import appShellStudio from '../../../../../../../product/components/application-structures/app-shell/docs/studio.json' with { type: 'json' };
import type { WorkspaceOptions } from '../../../../../../../product/components/application-structures/app-shell/examples/adaptive-workspace/workspace.tsx';
import type { StudioAdapter } from '../model.ts';

type PreviewProps = import('react').ComponentProps<StudioAdapter['Preview']>;
type WorkspaceComponent = typeof import('../../../../../../../product/components/application-structures/app-shell/examples/adaptive-workspace/workspace.tsx').AdaptiveWorkspace;

const appShellConfiguration = bindStudioConfiguration(resolveStudioConfiguration(appShellStudio.configuration), {
  headerLabel: { available: (c: Configuration) => c.header === true },
  footerLabel: { available: (c: Configuration) => c.footer === true },
  mobileBelow: { available: (c: Configuration) => ['adaptive','rail','compact'].includes(String(c.navigation)) },
  expandedFrom: { available: (c: Configuration) => c.navigation === 'adaptive' },
});
export const appShellFields = appShellConfiguration.fields;

function AppShellPreview({ config, report }: PreviewProps) {
  const [Workspace, setWorkspace] = useState<WorkspaceComponent | null>(null);
  const [failed, setFailed] = useState(false);
  // Keep the product-owned example browser-loaded with matching SSR and hydration.
  useEffect(() => {
    let active = true;
    import('../../../../../../../product/components/application-structures/app-shell/examples/adaptive-workspace/workspace.tsx').then(module => {
      if (active) setWorkspace(() => module.AdaptiveWorkspace);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);
  // The existing Studio normalizer validates the authored fields before rendering;
  // this intersection narrows its heterogeneous configuration to the example contract.
  return Workspace ? <Workspace options={config as Configuration & WorkspaceOptions} embedded {...(report ? { report } : {})} /> :
    <Text role={failed ? 'alert' : 'status'}>{failed ? 'Unable to load the workspace preview. Open the full example below.' : 'Loading workspace preview…'}</Text>;
}

export function makeAppShellPlayground(example: { source: string; styleSource?: string }) {
  const marker = /export const workspaceDefaults: WorkspaceOptions = \{[\s\S]*?\n\};/;
  const matched = example.source.match(marker)?.[0];
  if (!matched) throw new Error('AppShell source defaults missing');
  const declared = JSON.parse(matched.replace('export const workspaceDefaults: WorkspaceOptions = ', '').slice(0,-1)) as Record<string, unknown>;
  const defaults = defaultsFor(appShellFields);
  if (Object.keys(declared).length !== Object.keys(defaults).length || Object.keys(defaults).some(key => defaults[key] !== declared[key])) throw new Error('AppShell Studio defaults differ from example');
  return {
    studio: true, compactPresets: true, reportsValueChanges: true, canvas: 'wide', ...appShellConfiguration,
    Preview: AppShellPreview,
    source: (config: Configuration) => example.source.replace(marker, 'export const workspaceDefaults: WorkspaceOptions = ' + JSON.stringify(config,null,2) + ';'),
    companionSource: example.styleSource,
  } satisfies StudioAdapter;
}
