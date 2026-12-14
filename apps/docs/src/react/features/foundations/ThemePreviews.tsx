import { ThemeScope, colors, tokens } from '@vyrnforge/react';
import { Flow, AutoGrid } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Button } from '@vyrnforge/react/button';

const previews = [
  { name: 'Light', theme: 'light' },
  { name: 'Dark', theme: 'dark' },
  { name: 'Custom dark', theme: 'dark', colors: {
    primary: '#c6a4ff', accentHover: '#d6c0ff', accentPressed: '#aa84f2',
    onAccent: '#18082f', danger: '#ff8f94',
  } },
] as const;

/** Use the real shared theme scope; examples are not a second theme engine. */
export function ThemePreviews() {
  return <AutoGrid gap="md" minItemSize="12rem" data-vf-docs-react-theme-previews="">
    {previews.map(item => <ThemeScope key={item.name} theme={item.theme}
      {...('colors' in item ? { colors: item.colors } : {})} as="section"
      aria-label={item.name + ' semantic colors'}
      style={{ backgroundColor: colors.surface, color: colors.text, border: '1px solid ' + colors.border,
        borderRadius: tokens.radius.surface, padding: tokens.space.md }}>
      <Flow gap="sm">
        <Text as="h3" variant="heading-sm">{item.name}</Text>
        <Text as="p" tone="primary">Primary accent</Text>
        <Text as="p" tone="secondary">Secondary text</Text>
        <Text as="p" tone="danger">Danger text</Text>
        <Button type="button" variant="primary">Primary action</Button>
      </Flow>
    </ThemeScope>)}
  </AutoGrid>;
}
