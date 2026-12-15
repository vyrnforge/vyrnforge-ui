# Button

Use Button for an immediate action or command. Use a link when the user intent is navigation to another destination.

## When to use

Use Button for an immediate action such as Save, Cancel, Submit or Retry. Prefer a link for navigation.

Choose a short, specific, visible label. See the separate Button Group guide to arrange related commands, or ToggleButton for a persistent on/off command.

## Native baseline

Every VyrnForge Button renders a real `<button>`. Browser activation, focus, disabled state and form submission remain native. Framework adapters provide idiomatic authoring, not a replacement interaction system.

Use an explicit `type` in forms: `submit` submits, `reset` resets and `button` performs a non-submit command.

## Variants

Choose emphasis according to the action's priority:

- `primary` for the main action in a decision area.
- `secondary` for a supporting alternative.
- `ghost` for a quieter command.

Variants change appearance, not keyboard, focus or form semantics. Avoid making every nearby action primary.

## Sizes

Omit `size` to follow applicable scoped control sizing, otherwise inherited density, or choose explicit `sm`, `md` or `lg` for nominal 32, 40 or 48 CSS pixel minimums at the default font scale. Sizes affect the visible control, not its activation contract. Keep focus and pointer targets usable under zoom and compact density.

## States and async work

Use native `disabled` when the action is unavailable. Use loading with `aria-busy="true"` while the application's work is in progress.

**Loading does not automatically prevent repeat activation.** If that is required, explicitly disable the Button or guard the handler. Applications own async execution, error recovery, and confirmation policy.

## Accessible icon actions

Use `iconOnly` (React/Vue/Angular) or `data-vf-icon-only` (Native Web) on an ordinary Button for a square icon action. It retains explicit `sm|md|lg` sizes, applicable scoped sizing or inherited density when size is omitted, and the native button behavior; it is not a second IconButton component.

Give every icon-only action a stable, localized accessible name using `aria-label` or `aria-labelledby`. Treat the icon as decorative. Prefer `ghost` for quiet toolbar actions and reserve `primary` for a genuinely primary action.

An icon-only loading Button shows one centered busy indicator and keeps `aria-busy`; loading still does not disable activation. For an icon beside visible text, omit `iconOnly` and use normal Button padding.

## Forms

Buttons retain native form participation. Inside a form, a Button without `type` defaults to **submit**. Prefer `type="submit"`, `type="reset"`, or `type="button"` explicitly to communicate intent; retain native `name`, `value` and `form` behavior.

The demonstration uses a labeled Input and local handlers to show submit, reset and non-submit results. Those handlers are example application code; VyrnForge does not provide your validation, submission or persistence workflow.

## Density and target sizing

Without an applicable scoped size, inherited `comfortable|compact` density affects omitted-size geometry (40 or 32 CSS px nominally), independently of explicit `sm|md|lg` and theme. Native Web omits `data-vf-size` for inherited sizing; the framework adapters emit that marker only for an explicit size (FAB retains its independent default). Existing explicit `md` in compact scopes now stays medium; omit it to inherit compact geometry. Angular size signals may return `undefined` for omitted size. Compact must not compromise focus visibility, accessible names or target usability. There is no global `large` density.

Text actions wrap within their available width and may grow vertically at enlarged text sizes. Icon-only actions retain their square target. Check narrow layouts, 200% text, RTL, forced colors and reduced motion rather than treating a smaller target as automatically appropriate.

The executable Density gallery compares explicit and inherited sizes alongside search/filter commands, labeled fields and choices. Change appearance, density and direction independently; the composition owns wrapping and spacing, not a new control runtime. Multiline fields, native picker affordances and choice artwork retain their distinct geometry. Commands demonstrate local interaction only.

## Interaction and focus

Enter, Space and pointer activation are native. Focus stays with the button; VyrnForge styles `:focus-visible` rather than introducing custom keyboard navigation. Do not add key handlers that recreate browser button behavior.

## Accessibility

Provide a clear accessible name through visible text or an explicit naming relationship. Keep the native button host and native `disabled` rather than adding a redundant role or using `aria-disabled` as a substitute.

The loading indicator is decorative; `aria-busy="true"` communicates busy state without changing the Button's name. Check keyboard and focus-visible styling, contrast, forced colors and zoom. Automated checks do not replace human assistive-technology review.

## Styling and adaptation

The canonical stylesheet comes from `@vyrnforge/web`. Use supported public tokens and theme hooks; private `--_vf-` properties are not customization APIs. Styling preserves logical direction, forced colors and reduced-motion preferences.

## Framework availability

Native Web uses a native `<button data-vf-button>`. React provides the public `Button` component and a framework-scoped React documentation guide; Angular provides `VfButtonDirective` on a native button; Vue provides `Button` with native attributes and slot content. All available ports preserve the shared button semantics with idiomatic authoring. Elements Button is intentionally not shipped; do not create a custom element to reproduce native button activation.

Documentation completeness and rollout may differ across frameworks. An implementation export does not by itself establish a fully reviewed guide, independent assistive-technology acceptance, or release readiness.

## Contract and evidence boundaries

Button has no built-in asynchronous operation, busy-state controller, form submission handler, or programmatic focus manager. Consumer code owns these concerns. The component's keyboard, form, accessibility, visual, and runtime expectations are defined by the canonical Button Contract; automated browser checks and component evidence prove only their tested revision and surfaces, not universal assistive-technology or production readiness.

## Floating Action Button

The default floating elevation reduces during a press, without changing the native action bounds. A consumer-defined FAB shadow remains authoritative; forced colors and disabled presentation suppress elevation.

Use FAB for a prominent, spatially separated immediate command. It is an elevated Button presentation, not another interaction model. A standard FAB is icon-only; give it a localized accessible name. Extended FAB has visible text and optional decorative artwork. Use small (44px), medium (56px), or large (64px), rounded, round (circle or pill), or square shape. The shared CSS enforces a minimum 44px target even under compact density.

Primary and secondary indicate emphasis. Accent is the default tone; neutral, success, danger, warning and info reuse semantic color pairs. Reserve semantic status tones for actions whose meaning warrants them. Loading remains independent of disabled; explicitly disable or guard an async action if repeated activation must be prevented.

Placement is optional. Use Layout's Float recipe for viewport or positioned-container corners. Never cover a focused control or critical content: the application owns scroll clearance, sticky navigation and stacking. For a persistent action in a scrolling region, place Float outside the scrolling content within its positioned container. For inline sticky behavior use native CSS.

Native Web uses `button[data-vf-button][data-vf-fab]`, with `data-vf-icon-only` for an icon-only action, `data-vf-fab-shape`, `data-vf-fab-tone` and existing size/variant hooks. Use explicit native type and busy attributes. React and Vue expose `Fab` from their Button entrypoints. Angular uses `button[vfButton]` with `fab`, `extended`, `shape` and `tone` inputs. Elements uses the same native button with shared CSS, not a custom activation element.

Use the existing Tooltip for optional descriptions; it does not replace the accessible name. SpeedDial is outside this presentation contract.
