# ContextMenu

Expose commands associated with a particular region or object. ContextMenu is not destination navigation. Provide an ordinary visible action surface as well, especially for touch users and discoverability.

## Anatomy and behavior

The managed trigger opens the named command menu on right-click or ContextMenu/Shift+F10. The existing surface is anchored to the invoking element, not the exact pointer coordinates. Arrow Up and Down, Home and End, and typeahead move through commands. Disabled items remain focusable but cannot execute. Escape dismisses and restores the invoking region; outside dismissal preserves outside focus. The browser owns top-layer behavior and collision fallback.

## Command presentation

Use the same Menu row hooks for artwork, labels, descriptions and trailing supplemental text, including the logical label spacing and bounded trailing column; use danger tone for destructive commands. Shortcut labels do not register shortcuts. Do not place interactive controls inside command items. The current ContextMenu contract exposes flat commands, not nested or checked/radio items. Use Menu or another appropriate composition when those requirements differ.

## Native Web

The CSS and native popover provide presentation and browser dismissal, not the managed context invocation and keyboard model. Use a managed adapter or author and validate the required behavior. The consumer owns command execution, permission policy and confirmation.

Disabled commands use the shared disabled foreground for the complete row, without enabled hover paint. They retain a visible keyboard focus outline; their inability to execute is unchanged.

## Language and typeahead

Enhanced ports match authored command text using the nearest native `lang` declaration on the popup content or its ancestors. Missing, empty, or malformed language uses locale-neutral Unicode casing. Typing moves focus without activating commands. Focusable disabled commands retain their existing navigation and activation policy. Language and direction remain independent.

## Keyboard composition

Enhanced ports ignore composing keyboard events for component-owned commands, without canceling the input method or changing the native keyboard baseline. Ordinary keyboard interaction resumes when composition ends.

## Uncontrolled defaults

The default open input initializes uncontrolled open state once. Later consumer changes to the default input do not replace that state; use controlled open ownership for external updates. Context invocation still supplies the presentation anchor.

## Semantic event contracts

Open-state changes carry a boolean. Command selection is an intent notification with no payload; the consumer owns command identity and execution. Vue declares the existing `update:open` and `select` events with those types, matching React and Angular semantics. No event name, keyboard policy or command execution responsibility changes.
