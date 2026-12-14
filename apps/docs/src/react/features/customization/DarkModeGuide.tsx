import { useState } from 'react';
import { Link } from '@vyrnforge/react/link';
import { Button } from '@vyrnforge/react/button';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { GuideLayout, GuideHeader, GuideSection, CodeExample } from './GuideLayout.tsx';
import type { DocsLinks } from '../../app/page-model.ts';
import { ThemeScope } from '@vyrnforge/react';
type Mode = 'light' | 'dark' | 'system';
const modes: readonly Mode[] = ['light','dark','system'];
const sections = [{id:'vf-docs-dark-modes',title:'Built-in modes'},{id:'vf-docs-dark-system',title:'System preference'},{id:'vf-docs-dark-ssr',title:'Server rendering'}];
function DemoContent({ heading }: { heading: string }) {
  const [status, setStatus] = useState('');
  return <Flow gap="sm">
    <Text as="h3" variant="heading-sm">{heading}</Text>
    <Text as="p">Readable text and interactive controls share the same semantic colors.</Text>
    <Text as="p" tone="secondary">Secondary text uses the muted foreground role.</Text>
    <Flow direction="inline" wrap="wrap" gap="sm">
      <Button type="button" variant="primary" onClick={() => setStatus('Primary preview action activated')}>Save changes</Button>
      <Button type="button" variant="secondary" onClick={() => setStatus('Secondary preview action activated')}>Secondary action</Button>
    </Flow>
    <Text as="p" role="status" aria-live="polite" data-vf-docs-preview-feedback="">{status}</Text>
  </Flow>;
}
export function DarkModeGuide({ links }: { links: DocsLinks }) {
  const [mode, setMode] = useState<Mode>('light');
  const source = "import { ThemeScope, Text, Button } from '@vyrnforge/react';\n\n" +
    '<ThemeScope theme="' + mode + '">\n' +
    '  <Text as="p">Theme-aware content</Text>\n' +
    '  <Button variant="primary">Continue</Button>\n' +
    '</ThemeScope>';
  return <GuideLayout sections={sections}><Flow as="article" gap="2xl" className="vf-docs-article" data-vf-docs-react-dark-mode="">
    <GuideHeader title="Dark mode" description="Switch light, dark and system appearances without a JavaScript palette or mandatory theme provider." />
    <GuideSection id="vf-docs-dark-modes" title="Try the built-in modes">
      <Text as="p">The selected mode is applied directly to this preview, not to the entire documentation app.</Text>
      <Flow direction="inline" wrap="wrap" gap="sm" role="group" aria-label="Preview appearance" data-vf-docs-dark-controls="">
        {modes.map(value => <Button key={value} type="button" variant={mode === value ? 'primary' : 'secondary'} aria-pressed={mode === value} onClick={() => setMode(value)}>{value.charAt(0).toUpperCase()+value.slice(1)}</Button>)}
      </Flow>
      <div data-vf-docs-dark-selected={mode}>
        <ThemeScope as="section" theme={mode} className="vf-docs-customization-preview" aria-label={mode + ' mode preview'}>
          <Flow gap="md"><DemoContent heading={mode === 'system' ? 'System preference' : mode === 'dark' ? 'Dark appearance' : 'Light appearance'} /></Flow>
        </ThemeScope>
      </div>
      <CodeExample source={source} label="React theme scope" />
    </GuideSection>
    <GuideSection id="vf-docs-dark-system" title="Follow system preference">
      <Text as="p">Light is deterministic by default. Use theme="system" to opt into the browser prefers-color-scheme media query. A nested system region also resets correctly inside a different parent theme.</Text>
      <CodeExample source={'[data-vf-theme="system"] { color-scheme: light; }\n@media (prefers-color-scheme: dark) {\n  [data-vf-theme="system"] { color-scheme: dark; }\n}\n\n/* VyrnForge supplies the actual semantic token mappings. */'} label="Conceptual browser behavior" />
    </GuideSection>
    <GuideSection id="vf-docs-dark-ssr" title="Server rendering and application preference">
      <Text as="p">The framework-neutral theme attribute works before React hydration when server markup and the Web stylesheet are present. If an application adds a persisted user preference, the application owns its storage, first-paint synchronization and policy. VyrnForge does not require a theme manager.</Text>
      <Text as="p">Use color-scheme so native form controls follow the appearance. Test focus, contrast and forced-colors behavior for custom palettes.</Text>
      <Text as="p"><Link href={links.themes}>Theming and custom brand scopes</Link>{' · '}<Link href={links.color}>Color roles</Link></Text>
    </GuideSection>
  </Flow></GuideLayout>;
}
