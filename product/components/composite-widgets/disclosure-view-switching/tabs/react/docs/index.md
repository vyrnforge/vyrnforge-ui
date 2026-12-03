# React Tabs

Use TabsRoot, TabsList, TabsTab and TabsPanel. The root owns one selected value.

## React setup

```tsx
import { TabsRoot, TabsList, TabsTab, TabsPanel } from '@vyrnforge/react/tabs';

<TabsRoot defaultValue="overview">
  <TabsList aria-label="Account sections">
    <TabsTab value="overview">Overview</TabsTab>
    <TabsTab value="security">Security</TabsTab>
  </TabsList>
  <TabsPanel value="overview">Overview content</TabsPanel>
  <TabsPanel value="security">Security content</TabsPanel>
</TabsRoot>;
```

Use value and onValueChange for controlled selection, or defaultValue for uncontrolled selection, never both. Set orientation to vertical or activation to manual when appropriate. Supply dir="rtl" for the logical keyboard direction. The browser import includes canonical component CSS; see the styling guide for SSR.

## Presentation choices

Set the documented list attributes on TabsList, and the side layout attribute on a vertical TabsRoot. The attributes are shared Web styling hooks; the React selection and keyboard API is unchanged.

```tsx
import { TabsRoot, TabsList, TabsTab, TabsPanel } from '@vyrnforge/react/tabs';
import { Icon } from '@vyrnforge/react/icon';
import { homeIcon } from '@vyrnforge/icons/home';

<TabsRoot defaultValue="overview">
  <TabsList aria-label="Account sections" data-vf-tabs-overflow="scroll" data-vf-tabs-appearance="pill">
    <TabsTab value="overview">
      <span data-vf-tabs-label="">
        <Icon icon={homeIcon} /> Overview
      </span>
    </TabsTab>
    <TabsTab value="security">Security and access</TabsTab>
  </TabsList>
  <TabsPanel value="overview">Overview content</TabsPanel>
  <TabsPanel value="security">Security content</TabsPanel>
</TabsRoot>;
```

The Studio demonstrates horizontal overflow, vertical side layout, explicit size, icon composition, and manual activation using the same public parts. Prefer a meaningful label even when artwork is present.
