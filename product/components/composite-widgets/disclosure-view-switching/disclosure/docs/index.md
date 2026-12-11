# Disclosure

One independent expandable content section.

## When to use

Use Disclosure when a local section may be expanded or collapsed. Use Accordion for coordinated sections.

## Accessibility

Keep the trigger named, retain its native button semantics and do not measure a hidden panel as a visible surface.

## Uncontrolled defaults

The default input initializes uncontrolled open state once. Later consumer changes to the default input do not replace committed state; use the corresponding controlled input for external updates.

## Semantic event contracts

Open-state notifications carry a boolean. Disabled and idempotent requests remain suppressed. Vue's existing model and openChange events expose this type, matching React and Angular semantics. Authored Elements and native Web contracts are unchanged.
