import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Link } from '@vyrnforge/react/link';
import { CodeBlock } from '@vyrnforge/react/code';
import type { DocsLinks } from '../../app/page-model.ts';

export function StylingGuide({ links }: { links: DocsLinks }) {
  return (
    <Flow as="article" gap="2xl" className="vf-docs-article" data-vf-docs-react-styling="">
      <header className="vf-docs-component-header">
        <Text as="h1" variant="heading-lg">Styling &amp; CSS</Text>
        <Text as="p" variant="body-lg">Load shared Web styles and customize applications without creating React-specific component CSS.</Text>
      </header>
      <Flow as="section" gap="md" aria-labelledby="react-foundation-style-delivery">
        <Text as="h2" variant="heading-md" id="react-foundation-style-delivery">CSS delivery</Text>
        <Text as="p">The canonical CSS is provided by @vyrnforge/web. Supported CSS-aware React browser bundlers can load it through browser package exports. Server rendering does not inject styles: ensure your application serves the extracted styles or imports the Web aggregate before hydration.</Text>
        <CodeBlock tabIndex={0}>{"import '@vyrnforge/web/styles.css';"}</CodeBlock>
        <Text as="p">The reset stylesheet is separate and opt-in. Granular Web CSS entrypoints are available when an application needs explicit component-style loading.</Text>
      </Flow>
      <Flow as="section" gap="md" aria-labelledby="react-foundation-style-overrides">
        <Text as="h2" variant="heading-md" id="react-foundation-style-overrides">Application customization</Text>
        <Text as="p">Prefer semantic tokens, documented component tokens, and public styling hooks. VyrnForge uses low-specificity namespaced cascade layers so ordinary consumer CSS can override its normal styles without !important.</Text>
        <CodeBlock tabIndex={0}>{".account-summary {\n" +
        "  background: var(--vf-color-surface);\n" +
        "  color: var(--vf-color-text);\n" +
        "  border: 1px solid var(--vf-color-border);\n" +
        "  padding: var(--vf-space-lg);\n" +
        "}"}</CodeBlock>
        <Text as="p">Avoid internal --_vf-* variables, deeply nested DOM selectors or per-component hardcoded appearance maps. Custom brand colors must preserve contrast, focus visibility, disabled states, forced colors and reduced-motion behavior.</Text>
      </Flow>
      <Flow as="section" gap="sm" aria-labelledby="react-foundation-style-next">
        <Text as="h2" variant="heading-md" id="react-foundation-style-next">Related foundations</Text>
        <Text as="p">
          <Link href={links.tokens}>Design token roles and references</Link>
        </Text>
        <Text as="p">
          <Link href={links.themes}>Light, dark and custom themes</Link>
        </Text>
      </Flow>
    </Flow>
  );
}
