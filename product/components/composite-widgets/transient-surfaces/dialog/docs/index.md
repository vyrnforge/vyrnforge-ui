# Dialog

Dialog is a focused native modal for a genuine decision or scoped task.

## When to use

Use Dialog when continuing requires focused interaction. Do not interrupt routine status or recovery with a modal. Native dialog and showModal own modality and the top layer; do not add a global overlay manager or render a separate Backdrop inside it.

## Behavior and accessibility

Use a visible DialogTitle or an authored accessible name. Supply descriptionId and matching DialogDescription when the description is concise and necessary. The native dialog chooses initial focus by default; use initialFocusRef for a justified target. Controlled open remains authoritative, and onDismissRequest can prevent Escape, backdrop or close-control requests. Backdrop dismissal defaults to false. Restore focus to the initiating control or an appropriate application-owned destination if it disappears.

## Composition

Reuse Button for the trigger and native DialogClose for dismissal. The close part accepts native button attributes and can use the shared Button styling hooks. Use AlertDialog for a required acknowledgement or high-risk decision, and Drawer for an edge-attached modal panel. Application owns business actions, validation and committed state.

## Surface anatomy

Optional header, body and footer regions organize authored content and actions. In Native Web use the shared `data-vf-dialog-header`, `data-vf-dialog-body` and `data-vf-dialog-footer` hooks; `data-vf-dialog-divider` adds a boundary to header or footer. Flat compositions remain supported, including viewport-bounded padding and surface dimensions at short heights and enlarged text. Structured direct children allow the body to scroll while actions remain available; very short surfaces may scroll as a whole. Regions add no dismissal or decision policy.

Angular provides the standalone `VfDialogHeaderDirective` (`vfDialogHeader`) and `VfDialogFooterDirective` (`vfDialogFooter`) alongside the existing Body directive. Set `divider` on either region to add its boundary, or bind `[divider]="false"` to omit it. These presentational directives map to the shared Web hooks and do not own modal state or focus.

Structured surfaces use a token-scaled title and responsive viewport-bounded insets and gaps to preserve usable inline space at enlarged text. Long or unusually short compositions still scroll; never truncate the title or hide an action to force everything onto one screen.

Vue exposes `DialogHeader` and `DialogFooter` with an optional boolean `divider` prop, alongside `DialogBody`. The regions reuse the shared Dialog hooks and do not own focus or dismissal. In Elements, author the native regions with the shared Dialog hooks directly.

## Semantic event contracts

Vue exposes typed boolean `update:modelValue` and `openChange` notifications and a cancelable `dismissRequest` containing the existing reason. Drawer and AlertDialog reuse the same Vue root options and forward the original request object, without introducing separate modal state or focus handling.

An accepted native close reconciles controlled open state and restores the still-valid previous focus target when focus remains on the modal or document body. A rejected close restores the native modal without replacing the original focus-restoration target; neither path fabricates a user dismissal reason. Elements retains the committed host `open` attribute until the owner changes it or accepts a dismissal request.
