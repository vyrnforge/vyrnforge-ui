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
