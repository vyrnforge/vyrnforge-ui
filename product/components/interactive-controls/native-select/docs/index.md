# NativeSelect

## When to use

Use the native HTML select for browser-owned selection and form participation. Preserve select/option/optgroup semantics, native keyboard and picker UI, value, multiple, required, disabled, association, validation and reset. NativeSelect has no true read-only state. Use custom Select for rich option composition and custom popup presentation.

## Appearance and accessibility

React single-value pickers accept decorative `leading` and `indicator` artwork. The native arrow returns in forced colors. Use `variant="plain"` for toolbar pickers with a visible label or an accessible name.

Shared editor appearance and control tokens define outlined, filled, underlined, semantic sm/md/lg sizing and full width. Keep native size independent of visual size. Omitted visual size follows applicable scoped control sizing, otherwise inherited default density. The picker itself remains browser-owned. Framework integrations expose idiomatic APIs; React is the first new convenience surface. New presentation and cross-port regression evidence are required before promotion.

For compact inline compositions, use the small visual size; native single-select indicators reserve their own space. Omitted sizing inherits both control height and editor padding. Explicit sizes use the shared editor inset rhythm. The browser retains native option presentation and form semantics.
