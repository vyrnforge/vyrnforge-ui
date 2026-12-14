import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Link } from '@vyrnforge/react/link';
import { CodeBlock } from '@vyrnforge/react/code';
import type { DocsLinks } from '../../app/page-model.ts';
import { ThemePreviews } from './ThemePreviews.tsx';

export function ThemingGuide({ links }: { links: DocsLinks }) {
  const accentExample = "import { ThemeScope, Text, Flow, Button, tokens } from '@vyrnforge/react';\n\n" +
    '<ThemeScope theme="dark">\n' +
    '  <Text as="p" tone="primary">Primary / accent</Text>\n' +
    '  <Text as="p" tone="secondary">Secondary / muted</Text>\n' +
    '  <Text as="p" tone="danger">Danger</Text>\n' +
    '  <Button type="button" variant="primary">Primary action</Button>\n' +
    '</ThemeScope>\n\n' +
    '<Flow style={{ padding: tokens.space.md }}>Token-aware spacing</Flow>';
  const localExample = '<ThemeScope theme="dark" colors={{\n' +
    "  primary: '#a6c8ff', accentHover: '#c2d9ff', accentPressed: '#80aef2',\n" +
    "  onAccent: '#10284f', danger: '#ff908e'\n" +
    '}}>\n  <Text as="p" tone="primary">Custom accent</Text>\n</ThemeScope>';
  const brandExample = '[data-vf-theme="acme-light"] {\n' +
    '  color-scheme: light;\n' +
    '  --vf-color-accent-background: #1758c0;\n' +
    '  --vf-color-accent-background-hover: #0f4cad;\n' +
    '  --vf-color-accent-background-pressed: #0b3b85;\n' +
    '  --vf-color-accent-foreground: #fff;\n' +
    '}\n\n[data-vf-theme="acme-dark"] {\n' +
    '  color-scheme: dark;\n' +
    '  --vf-color-accent-background: #a6c8ff;\n' +
    '  --vf-color-accent-background-hover: #c2d9ff;\n' +
    '  --vf-color-accent-background-pressed: #80aef2;\n' +
    '  --vf-color-accent-foreground: #10284f;\n' +
    '}';
  return (
    <Flow as="article" gap="2xl" className="vf-docs-article" data-vf-docs-react-themes="">
      <header className="vf-docs-component-header">
        <Text as="h1" variant="heading-lg">Theming</Text>
        <Text as="p" variant="body-lg">Light, dark, system and branded appearances using shared semantic Web tokens.</Text>
      </header>
      <Flow as="section" gap="md" aria-labelledby="react-token-quickstart">
        <Text as="h2" variant="heading-md" id="react-token-quickstart">Use semantic colors</Text>
        <Text as="p">Text and SVG Icon accept tone=&quot;primary&quot;, &quot;secondary&quot;, &quot;accent&quot; or &quot;danger&quot;. The names resolve to CSS tokens, so light, dark and custom scopes change the colors automatically.</Text>
        <CodeBlock tabIndex={0}>{accentExample}</CodeBlock>
        <Text as="p">primary is the action accent; secondary means muted text. Button variants express control treatments and remain independent of text tone.</Text>
      </Flow>
      <Flow as="section" gap="md" aria-labelledby="react-token-preview">
        <Text as="h2" variant="heading-md" id="react-token-preview">Light, dark and local override previews</Text>
        <ThemePreviews />
        <Text as="p">These regions inherit the normal CSS theme scopes. No React Context, theme registry, JavaScript color lookup or duplicate stylesheets.</Text>
      </Flow>
      <Flow as="section" gap="md" aria-labelledby="react-token-local">
        <Text as="h2" variant="heading-md" id="react-token-local">Custom colors in one scope</Text>
        <CodeBlock tabIndex={0}>{localExample}</CodeBlock>
        <CodeBlock tabIndex={0}>{"import { ThemeScope, Skeleton, Progress } from '@vyrnforge/react';\n\n<ThemeScope tokens={{ skeleton: { duration: '2s' }, progress: { size: '8px' } }}>\n  <Skeleton />\n  <Progress aria-label=\"Upload\" value={48} max={100} />\n</ThemeScope>"}</CodeBlock>
        <Text as="p">Pass only the roles you need. When changing primary/accent Button colors, also define accentHover, accentPressed and onAccent for coherent interactive states and contrast. A normal style prop can explicitly override a token.</Text>
      </Flow>
      <Flow as="section" gap="md" aria-labelledby="react-theme-function">
        <Text as="h2" variant="heading-md" id="react-theme-function">Create a theme with a function</Text>
        <Text as="p">For richer palettes and reusable brand variants, use createTheme from @vyrnforge/react with typed React color and token groups. It delegates to the shared theme authoring foundation. createTheme maps your own named color shades to existing public semantic roles, supplies complete light/dark defaults, and supports extension from a base theme. The output is normal CSS: no required provider or registration.</Text>
        <CodeBlock tabIndex={0}>{"import { createTheme, renderThemeCss } from '@vyrnforge/react';\n\nconst oceanLight = createTheme({\n  name: 'ocean-light',\n  appearance: 'light',\n  palette: { ocean: {\n    50: '#ecfeff', 100: '#cffafe',\n    600: '#0f766e', 700: '#115e59', 800: '#134e4a',\n  } },\n  colors: {\n    accent: '{ocean.600}',\n    accentHover: '{ocean.700}',\n    accentPressed: '{ocean.800}',\n    onAccent: '#ffffff',\n    accentSubtle: '{ocean.50}',\n    accentSubtleHover: '{ocean.100}',\n  },\n  tokens: { radius: { surface: '0.75rem' } },\n});\n\nconst oceanRounded = createTheme({\n  name: 'ocean-rounded',\n  base: oceanLight,\n  tokens: { radius: { control: '0.75rem' }, skeleton: { duration: '2s' } },\n});\n\nconst css = [oceanLight, oceanRounded].map(renderThemeCss).join('\\n');\n// Write css to your app stylesheet during your build."}</CodeBlock>
        <Text as="p">Author light and dark themes separately when brand contrast differs. Do not assume light colors automatically produce an accessible dark scheme. The function does not add runtime styles; deliver its CSS through your application build.</Text>
      </Flow>
      <Flow as="section" gap="md" aria-labelledby="react-token-brand">
        <Text as="h2" variant="heading-md" id="react-token-brand">Custom themes for both appearances</Text>
        <Text as="p">The CSS below is the portable stylesheet output, not React configuration. Prefer createTheme with named React tokens and renderThemeCss to produce it. Then use theme=&quot;acme-light&quot; or theme=&quot;acme-dark&quot;. No registration is needed.</Text>
        <CodeBlock tabIndex={0}>{brandExample}</CodeBlock>
        <Text as="p">Custom themes must set color-scheme correctly and be checked for contrast, focus and forced-colors behavior. system is a built-in opt-in appearance using prefers-color-scheme.</Text>
      </Flow>
      <Flow as="section" gap="sm" aria-labelledby="react-theme-links">
        <Text as="h2" variant="heading-md" id="react-theme-links">Related foundations</Text>
        <Text as="p">
          <Link href={links.tokens}>Explore design tokens</Link>
        </Text>
        <Text as="p">
          <Link href={links.styling}>Learn CSS loading and customization</Link>
        </Text>
        <Text as="p">
          <Link href={links.builder}>Create a theme in Theme Studio</Link>
        </Text>
        <Text as="p">
          <Link href={links.darkMode}>Configure dark mode</Link>
        </Text>
        <Text as="p">
          <Link href={links.rtl}>Use right-to-left content</Link>
        </Text>
      </Flow>
    </Flow>
  );
}
