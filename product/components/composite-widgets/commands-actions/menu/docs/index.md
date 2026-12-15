# Menu

Expose a compact set of commands from a trigger. Use navigation links for destinations, Tabs for local panel selection and a list of ordinary buttons when all actions should remain visible.

## Anatomy and behavior

A menu button opens a named command menu. Menu items are commands; a separator groups related commands without introducing another focus target. Nested menus provide a subordinate set of commands. The browser owns popover stacking and light dismissal; preferred anchor placement is subject to collision fallback.

## Usage and accessibility

Keyboard activation opens a menu and focuses an item. Arrow Up and Down, Home and End, and typeahead move among items in the managed adapters. Disabled commands remain focusable but cannot activate. Escape closes the menu, Tab exits it, and activation restores trigger focus where appropriate. Provide meaningful command names; never put additional interactive controls inside a menu item. The application owns command execution, permissions and confirmation.

## Native Web

The public CSS provides the menu presentation for authored markup and native popovers. CSS and native popover alone do not implement the full managed ARIA menu keyboard contract. Use ordinary native buttons or a disclosure for a simpler script-free action list; use a managed adapter or supply and validate the required menu behavior.

## Command presentation

The shared command surface uses token-backed control typography, readable row targets, disabled foreground distinction and a logical submenu indicator. Optional data-vf-menu-leading, data-vf-menu-label, data-vf-menu-description and data-vf-menu-trailing hooks compose decorative icons, label/description and supplemental content without introducing extra focus targets. Use data-vf-menu-tone="danger" only for destructive commands. Labels and descriptions use a logical vertical gap; supplementary trailing text aligns to the logical end and wraps rather than forcing a wider command popup. The shared scroll surface contains overscroll. Preserve clear accessible names and the existing keyboard contract. Menu, Menubar and ContextMenu share this command-row styling; each retains its own semantics. Do not make a command look checked without a supported selection contract.

Disabled commands use the shared disabled foreground role across their label, icon, description and shortcut text, without enabled hover paint. The neutral keyboard outline remains visible on focusable disabled items; the command still cannot execute. Forced colors uses the system disabled text color.

## Language and typeahead

Enhanced ports match authored command text using the nearest native `lang` declaration on the popup content or its ancestors. Missing, empty, or malformed language uses locale-neutral Unicode casing. Typing moves focus without activating commands. Focusable disabled commands retain their existing navigation and activation policy. Language and direction remain independent.

## Keyboard composition

Enhanced ports ignore composing keyboard events for component-owned commands, without canceling the input method or changing the native keyboard baseline. Ordinary keyboard interaction resumes when composition ends.

## Uncontrolled defaults

The default open input initializes uncontrolled open state once. Later consumer changes to the default input do not replace that state; use controlled open ownership for external updates.

## Semantic event contracts

Open-state changes carry a boolean. Command selection is an intent notification with no payload; the consumer owns command identity and execution. Vue declares the existing `update:open` and `select` events with those types, matching React and Angular semantics. No event name, keyboard policy or command execution responsibility changes.
