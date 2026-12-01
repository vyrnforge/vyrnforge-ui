# Vue SideNav

Import SideNav, SideNavList, SideNavItem and SideNavLink from `@vyrnforge/vue/side-nav`; load canonical `@vyrnforge/web/styles/side-nav.css`.

## Vue setup

```vue
<script setup>
import { SideNav, SideNavList, SideNavItem, SideNavLink } from '@vyrnforge/vue/side-nav';
</script>

<template>
  <SideNav aria-label="Workspace" variant="outlined" size="md">
    <SideNavList>
      <SideNavItem>
        <SideNavLink href="/overview" current>Overview</SideNavLink>
      </SideNavItem>
      <SideNavItem>
        <SideNavLink href="/inbox">
          Inbox
          <template #trailing>4 unread</template>
        </SideNavLink>
      </SideNavItem>
    </SideNavList>
  </SideNav>
</template>
```

Root props: variant (subtle, filled, outlined, minimal), size (sm, md, lg), orientation (vertical, horizontal), and collapsed (boolean). Omitted props preserve authored data-vf hooks; explicit props own the corresponding presentation hook. The default slot names the link, leading is decorative artwork, trailing is supplementary noninteractive content. With no adornment slots, existing authored children are left unchanged. Keep a visible expand control and discoverable icon labels for a collapsed rail. Routing, current destination and responsive focus recovery remain consumer-owned.

For controlled branches, compose the existing Vue DisclosureRoot, DisclosureTrigger and DisclosurePanel with data-vf-side-nav-branch, data-vf-side-nav-branch-trigger and data-vf-side-nav-branch-content hooks respectively. Load Disclosure's canonical stylesheet before SideNav's. Use native details/summary for uncontrolled authored branches when suitable.

The current prop sets aria-current=page; false or omitted preserves the authored fallback. Use real href values and normal native keyboard and modified-click behavior.
