# React TagGroup

## React setup

Import `TagGroupRoot, TagGroupItem, TagGroupRemove` from `@vyrnforge/react/tag-group` and load `@vyrnforge/web/styles/tag-group.css`.

Render the items from application state. Wire `onClick` on `TagGroupRemove` to update that state; the component does not automatically delete records.
