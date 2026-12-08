# React Popover

## React setup

Import `PopoverRoot, PopoverTrigger, PopoverContent` from `@vyrnforge/react/popover` and load `@vyrnforge/web/styles/popover.css`.

Use `defaultOpen` or `open` with `onOpenChange`, a supported `placement`, and `contentRole` when the content semantics require it.

If a native dismissal and subsequent trigger activation occur before the queued native toggle notification, `onOpenChange` receives the close and reopen requests in order. A controlled Popover reconciles to the value its owner commits; it does not force a rejected request. Native focus, placement and dismissal remain browser-owned.
