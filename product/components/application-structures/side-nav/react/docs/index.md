# React SideNav

Import SideNav parts from `@vyrnforge/react/side-nav`. The supported browser entrypoint supplies canonical styles in CSS-aware builds; deliver extracted CSS to SSR clients. No provider or routing adapter is required.

## React setup

```tsx
import { SideNav, SideNavList, SideNavItem, SideNavLink } from '@vyrnforge/react/side-nav';

<SideNav aria-label="Workspace" variant="subtle" size="md">
  <SideNavList>
    <SideNavItem><SideNavLink href="/overview" current>Overview</SideNavLink></SideNavItem>
    <SideNavItem><SideNavLink href="/projects">Projects</SideNavLink></SideNavItem>
  </SideNavList>
</SideNav>
```

Set variant, size, orientation and collapsed on SideNav. Pass decorative leading artwork and optional non-interactive trailing content to SideNavLink. The native anchor attributes, ref and consumer-supplied aria-current remain available; current=true sets page, and false or omitted preserves the authored fallback. For expansion, compose native details/summary or use SideNavBranch, SideNavBranchTrigger and SideNavBranchContent. These parts reuse the existing Disclosure contract (open, defaultOpen, onOpenChange, disabled and stable aria-controls); the consumer owns controlled expansion and responsive focus recovery. A parent route link and its expansion trigger must remain separate.

## React tokens

```tsx
import { createTheme } from '@vyrnforge/react';

const theme = createTheme({
  name: 'workspace',
  tokens: { navigation: { itemHeight: '2.75rem', itemRadius: '0.5rem', iconSize: '1.125rem', currentFontWeight: '600' } }
});
```

Apply the serialized theme with the normal ThemeScope and extracted CSS workflow. Theme Studio offers actual SideNav previews; the playground generates public component imports and usage.

```tsx
import { SideNavBranch, SideNavBranchTrigger, SideNavBranchContent, SideNavList, SideNavItem, SideNavLink } from '@vyrnforge/react/side-nav';

<SideNavBranch defaultOpen>
  <SideNavBranchTrigger>Projects</SideNavBranchTrigger>
  <SideNavBranchContent>
    <SideNavList>
      <SideNavItem><SideNavLink href="/projects/all">All projects</SideNavLink></SideNavItem>
    </SideNavList>
  </SideNavBranchContent>
</SideNavBranch>
```
