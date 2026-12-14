import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Link } from '@vyrnforge/react/link';
import { CodeBlock } from '@vyrnforge/react/code';
import type { DocsLinks } from '../../app/page-model.ts';

export function TokensGuide({ links }: { links: DocsLinks }) {
  const sample = "import { colors, tokens, Text, Flow } from '@vyrnforge/react';\n\n" +
    '<Flow gap="md" style={{ padding: tokens.space.lg }}>\n' +
    '  <Text as="p" tone="secondary">Supporting information</Text>\n' +
    '  <Text as="p" style={{ color: colors.text }}>Readable text</Text>\n' +
    '</Flow>';
  return (
    <Flow as="article" gap="2xl" className="vf-docs-article" data-vf-docs-react-tokens="">
      <header className="vf-docs-component-header">
        <Text as="h1" variant="heading-lg">Design tokens</Text>
        <Text as="p" variant="body-lg">One framework-neutral visual vocabulary, delivered through public Web CSS custom properties.</Text>
      </header>
      <Flow as="section" gap="md" aria-labelledby="react-foundation-token-basics">
        <Text as="h2" variant="heading-md" id="react-foundation-token-basics">Use semantic roles</Text>
        <Text as="p">Choose a color for its meaning, not a hardcoded palette value. React colors.primary aliases the existing accent role; colors.secondary aliases muted text. Text and Icon also accept a tone prop.</Text>
        <CodeBlock tabIndex={0}>{sample}</CodeBlock>
        <Text as="p">React colors and tokens are typed CSS var() references, not resolved colors or a parallel theme engine. They follow the canonical Web stylesheet in every appearance.</Text>
      </Flow>
      <Flow as="section" gap="md" aria-labelledby="react-foundation-token-catalog">
        <Text as="h2" variant="heading-md" id="react-foundation-token-catalog">Token categories</Text>
        <Text as="p">Public semantic colors cover accent, text, surface, border, danger, focus and disabled states. Public foundation values include spacing, typography, radius, shadows, control dimensions and motion. Component-specific overrides use named groups such as appShell, autoGrid, list, slider, skeleton, progress, loading, backdrop, editor and textField; use createTheme, ThemeScope tokens, or tokenStyle for scoped overrides. Optional component token references resolve only where a value is supplied; the shared stylesheet owns default fallbacks.</Text>
        <CodeBlock tabIndex={0}>{"colors.accent;        // var(--vf-color-accent-background)\n" +
        "colors.onAccent;      // var(--vf-color-accent-foreground)\n" +
        "colors.danger;        // var(--vf-color-danger-border)\n" +
        "tokens.space.md;      // var(--vf-space-md)\n" +
        "tokens.fontSize.lg;   // var(--vf-font-size-lg)\n" +
        "tokens.radius.control; // var(--vf-control-radius)"}</CodeBlock>
        <Text as="p">Reference/primitive values and private --_vf-* component implementation variables are not public customization contracts. Breakpoints are static build-time inputs, not runtime CSS custom properties.</Text>
      </Flow>
      <Flow as="section" gap="sm" aria-labelledby="react-foundation-token-next">
        <Text as="h2" variant="heading-md" id="react-foundation-token-next">Continue</Text>
        <Text as="p">
          <Link href={links.themes}>Apply colors and themes</Link>
        </Text>
        <Text as="p">
          <Link href={links.styling}>Load and customize CSS</Link>
        </Text>
      </Flow>
    </Flow>
  );
}
