# Button

Button performs an immediate action or command while preserving
native HTML button semantics.

Button belongs to the Action Family and shares its appearance,
content, interaction, geometry and accessibility foundations.

## When to use

Use Button for immediate commands such as Save, Cancel, Submit,
Delete or Retry.

Use a link when the primary intent is navigation.

Use other Action Family components when the interaction requires:

- FAB: a prominent, spatially separated action.
- ToggleButton: a persistent pressed or unpressed state.
- ButtonGroup: a collection of related commands.
- ToggleButtonGroup: selection among related options.
- SplitButton: a primary command with additional actions.

## Appearance

Choose visual emphasis through variant and semantic meaning
through tone.

Use size, shape, width and elevation to adapt Button to its
surrounding composition.

Avoid excessive visual emphasis. Reserve prominent appearance
for actions that deserve the user's attention.

Appearance does not change native interaction semantics.

Supported values and defaults are defined by the canonical
Action Family contracts and Button property contract.

## Size and density

Omit size to inherit applicable group sizing, scoped control
sizing or density.

An explicit size overrides inherited sizing.

Button supports compact and comfortable environments without
introducing component-specific density settings.

Text actions may grow vertically when content wraps or text
is enlarged.

Icon-only actions retain a square target. Icon-only geometry
takes precedence over full-width presentation.

Verify target usability, text enlargement and focus visibility
within the surrounding application.

## Content

Button supports three content regions:

- Leading: optional artwork before the main content.
- Main: the action label or custom non-interactive content.
- Trailing: optional artwork after the main content.

Leading and trailing positions follow logical text direction.

Managed framework adapters own content wrappers, supported
text isolation and loading indicator rendering.

Custom content remains consumer-owned. Do not place interactive
controls inside Button.

Unmanaged native Web markup requires explicit content anatomy
when these capabilities are needed.

## Icon-only actions

Use icon-only mode when a recognizable icon adequately represents
the action.

Provide a meaningful, localized accessible name through
aria-label or aria-labelledby.

Decorative icons and loading indicators must not replace the
accessible name.

Icon-only mode is part of Button, not a separate component.

## Loading and disabled state

Loading communicates that an operation is in progress.

Loading preserves the accessible name and content dimensions.
The loading indicator appears in the leading region when
suitable artwork is available, otherwise it appears centered.

Icon-only actions use a centered loading indicator.

Loading does not automatically prevent activation.

Explicitly disable Button or guard the application handler
when repeated activation must be prevented.

Native disabled state prevents activation and removes the
button from ordinary sequential keyboard navigation.

ARIA-disabled state communicates unavailability without
automatically changing native focusability.

Managed adapters guard ARIA-disabled activation. Unmanaged
native Web consumers must provide equivalent protection.

Application code owns asynchronous execution, cancellation,
error handling and operation feedback.

## Group participation

The React Button Group pattern lays out independent controls using Flow.
Pass appearance, size and disabled state to each control. Layout alone
provides no shared state. A disabled fieldset still applies native form rules.

Where an adapter supplies group defaults, explicit child appearance takes
precedence. A child cannot override a disabled ancestor group. Loading,
content, width, elevation and native type belong to each action.

## Native forms

Button preserves native form participation.

Choose the appropriate native button type:

- button: performs a non-submit command.
- submit: submits the associated form.
- reset: resets the associated form.

An omitted type retains native HTML behavior.

Native form attributes, including name, value and form,
remain available through the supported authoring surfaces.

Button does not implement application-level validation,
submission or persistence.

## Interaction and focus

Pointer activation, Enter, Space and sequential focus follow
native button behavior.

Do not add redundant keyboard handlers or button roles.

Managed adapters apply the shared activation policy before
performing internal action behavior.

Consumer event cancellation must prevent subsequent internal
activation.

Loading does not intentionally move focus.

## Accessibility

Provide a clear accessible name for every Button.

Preserve native semantics, meaningful content order, visible
keyboard focus and logical direction.

Use appropriate appearance and target dimensions for the
surrounding application.

Verify contrast, text enlargement, narrow layouts, reduced
motion and forced-colors presentation.

Application-level status messages may be necessary in addition
to aria-busy.

The canonical accessibility contract defines library and
consumer responsibilities.

Accessibility mapping does not establish WCAG conformance
without supporting acceptance evidence.

## Styling and theming

Button consumes the shared Action Family stylesheet and the
VyrnForge public token foundation.

Use supported theme tokens and public appearance properties
for customization.

Private CSS custom properties and internal content attributes
are implementation details, not general customization APIs.

Button-specific compatibility styling preserves supported
legacy appearances during migration.

## Framework availability

Button is designed for Native Web, React, Angular and Vue.

Each managed framework adapter uses its own idiomatic authoring
mechanism while preserving the shared interaction contract.

Native Web uses a real HTML button and the shared stylesheet.

A dedicated Elements Button is not required when native HTML
provides the necessary behavior.

Publication and acceptance status are determined independently
for each supported surface.

## Developer Studio

Edit Properties to update the live preview and React code. Use Events to check
activation and form submission. Inspect shows the rendered dimensions.

## Floating Action Button

Use the existing Fab export for a prominent, separate command. Provide
an accessible name for icon-only actions. Floating placement is optional.
Studio offers small, medium and large FAB sizes. The default is medium.

Omit `elevation` on React `Fab` to use the floating shadow and its pressed
state. Set `elevation="none"` to remove the shadow or choose `low`, `medium`
or `high` for an explicit level. Disabled and forced-color states suppress
the shadow. The Studio Default option omits the prop in copied JSX.

## Compatibility

Existing `primary` and `secondary` buttons continue to work. For new buttons,
use `solid` for the main action, `outline` for a secondary action and `ghost`
for a quieter command. Choose the tone separately.
