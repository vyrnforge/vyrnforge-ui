# React Kbd

React Kbd displays a keyboard key name inside native `kbd`; it does not register shortcuts or handle key events.

## React setup

```tsx
import { Kbd } from '@vyrnforge/react/kbd';

export function SearchHint() {
  return (
    <p>
      Press <Kbd variant="label-md">Ctrl</Kbd> + <Kbd variant="label-md">K</Kbd> to search.
    </p>
  );
}
```

Use `variant` for a shared typography role or omit it for the default keycap size. The key remains monospace in either case.

Application code owns the actual search shortcut and its discoverable non-shortcut alternative. Shared Kbd guidance covers semantics, accessibility and localization.
