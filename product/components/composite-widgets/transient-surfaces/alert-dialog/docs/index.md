# AlertDialog

AlertDialog reuses the native Dialog contract for a required decision or high-risk acknowledgement.

## When to use

Use it for a decision with meaningful consequences that genuinely requires focus. Explain the target, impact and recovery path. Do not use it for routine success, progress or ordinary warnings.

## Behavior and accessibility

The root has alertdialog semantics and backdrop dismissal is disabled. Provide an explicit title and description relationship; for destructive decisions, put the safe Cancel first and focus it initially. Escape and close-control requests follow the Dialog contract. Keep the committed open state authoritative.

## Action boundary

The action part is a native close-control intent, not an application commit. For an asynchronous or rejected commit, prevent default on the action, keep the dialog open and close it only after the owner confirms the intended result. Use consequence-specific action labels, not generic OK. Focus restoration follows Dialog; the consumer provides a meaningful fallback if the original trigger disappears.

## Surface anatomy

Optional header, body and footer regions organize authored content and actions. In Native Web use the shared `data-vf-dialog-header`, `data-vf-dialog-body` and `data-vf-dialog-footer` hooks; `data-vf-dialog-divider` adds a boundary to header or footer. Flat compositions remain supported. Structured direct children allow the body to scroll while actions remain available; very short surfaces may scroll as a whole. Regions add no dismissal or decision policy.

Angular provides the standalone `VfAlertDialogHeaderDirective` (`vfAlertDialogHeader`) and `VfAlertDialogFooterDirective` (`vfAlertDialogFooter`) alongside the existing Body directive. Set `divider` on either region to add its boundary, or bind `[divider]="false"` to omit it. These presentational directives map to the shared Web hooks and do not own modal state or focus.

Vue exposes `AlertDialogHeader` and `AlertDialogFooter` with an optional boolean `divider` prop, alongside `AlertDialogBody`. The regions reuse the shared Dialog hooks and do not own focus or dismissal. In Elements, author `data-vf-alert-dialog-header` and `data-vf-alert-dialog-footer` (or the shared Dialog hooks) on native regions inside the owned dialog; use the shared `data-vf-dialog-divider` opt-in. The owner maps its family-specific region hooks without affecting nested dialogs.

## Dismissal reason contract

AlertDialog exposes only `escape` and `close-control` dismissal reasons in the React, Angular and Vue public contracts. Backdrop requests are not part of its public policy. Vue reuses the Dialog root options and forwards the original cancelable request; it does not own another modal state machine.
