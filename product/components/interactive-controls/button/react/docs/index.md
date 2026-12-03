# React Button

React Button preserves the shared Button semantics with idiomatic JSX. Its public props and host-ref types belong in the separate API reference.

## React setup

```tsx
import { Button } from '@vyrnforge/react/button';

<Button type="button">Save changes</Button>
```

Application code supplies the action handler; the Button itself remains a native HTML button.

## Icon actions

Compose the public `Icon` inside `Button iconOnly` and provide an authored accessible name. Use ordinary Button padding when an icon accompanies visible text. Application code owns action handlers and asynchronous work.

## Floating Action Button

```tsx
import { Fab } from '@vyrnforge/react/button';
import { Icon } from '@vyrnforge/react/icon';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';

<Fab aria-label="Save bookmark"><Icon icon={bookmarkIcon} /></Fab>
<Fab extended shape="round"><Icon icon={bookmarkIcon} /> Save bookmark</Fab>
```

Compose label and artwork in either order. Use `variant`, `tone`, `size`, `shape`, `loading` and `disabled` for appearance/state. FAB defaults to `type="button"`; submit and reset remain explicit native types. For placement, import `Float` from `@vyrnforge/react/layout`. For global customization, use `createTheme({ name: 'brand', tokens: { fab: { radius: '1rem', heightMd: '3.5rem' } } })`. The Button playground includes FAB presentation and contained placement controls.
