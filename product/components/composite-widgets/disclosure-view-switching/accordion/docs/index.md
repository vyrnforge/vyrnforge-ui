# Accordion

Related disclosure sections with coordinated open state.

## When to use

Use Accordion for related sections. Single mode coordinates one open value; multiple mode permits independent open values. Collapsible single mode permits closing the active section.

## Accessibility

Use headings with a meaningful level and named triggers. Keep disabled sections inert and let the component expose expanded and panel relationships.

## Presentation

Heading level defines the document outline, not trigger size. Managed Accordion triggers use the existing shared control typography tokens; authored CSS and scoped control token overrides remain supported. Longer headings wrap rather than requiring a fixed line height or a different heading level.

The panel uses the existing readable body typography tokens, independently of the trigger's control typography. Application-authored headings, links, components and consumer CSS can override this default; no global prose/reset stylesheet is required.

## Uncontrolled defaults

The default input initializes uncontrolled selection once. Later consumer changes to the default input do not replace committed state; use the corresponding controlled input for external updates.

## Keyboard composition

Enhanced ports ignore composing keyboard events for component-owned keyboard navigation or resizing without canceling input-method behavior. Ordinary keyboard interaction resumes after composition.
