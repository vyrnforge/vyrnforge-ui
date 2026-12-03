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

## Bottom navigation

Set layout="bottom" on the existing SideNav root for a flat primary destination bar. Pass decorative leading artwork and visible labels. The native layout provides equal-width wrapping, stable block-start current indicators and safe-area padding. Bottom layout takes precedence over orientation and collapsed presentation; labels remain visible. Explicit layout="standard" clears the raw bottom hook; omitting layout preserves an authored data-vf-layout hook. Application layout owns positioning and route state. Choose bottom in the SideNav Playground or Bottom navigation in Theme Studio to preview the real public component.

```tsx
import { SideNav, SideNavList, SideNavItem, SideNavLink } from '@vyrnforge/react/side-nav';

<SideNav aria-label="Primary destinations" layout="bottom">
  <SideNavList>
    <SideNavItem>
      <SideNavLink href="/home" current>
        Home
      </SideNavLink>
    </SideNavItem>
    <SideNavItem>
      <SideNavLink href="/account">Account</SideNavLink>
    </SideNavItem>
  </SideNavList>
</SideNav>;
```

## Measured horizontal overflow

The measured overflow example renders one authored destination data set into a visible prefix and an in-flow More disclosure. Use controlled SideNavBranch, SideNavBranchTrigger and SideNavBranchContent, with inert presentation copies for measurement and declarative destination groups. Reserve More only when needed and restore focus after a focused destination changes groups. Preserve native link behavior and consumer-owned current state. Add, remove and rename destinations through the application data set; the example measures each item's geometry again on edits. Decorative catalog icons and noninteractive supplementary text are supported; do not copy arbitrary stateful children into measurement rows. The application owns current and focus policy when a destination is deleted. The example owns resize observation and teardown; there is no new public overflow controller or router.

## Studio composition scenarios

Choose Grouped destinations to author semantic section headings and supplementary project counts; choose Expandable branch or Controlled branch to explore the existing Disclosure-based expansion. A branch trigger is an action, not the destination. Current page remains independent of branch expansion. The Studio preview uses local demo state; copy the generated native-link source and connect real application destinations. A collapsed flat rail includes a visible expand/collapse action and a visible focus label for icon-only links. Supplementary and nested links retain visible labels instead of being forced into an icon-only rail.
