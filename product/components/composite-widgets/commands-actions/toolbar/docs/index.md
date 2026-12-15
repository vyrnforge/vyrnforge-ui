# Toolbar

A named group of related commands with managed keyboard navigation.

## When to use

Use a toolbar for a set of frequently used actions. Horizontal and vertical orientation define the keyboard navigation axis. Separators communicate command grouping and follow the toolbar orientation. Native pressed buttons retain a distinct persistent selected boundary; disabled commands do not acquire enabled hover feedback.

## Density and composition

Toolbar buttons and links use the shared automatic single-line control height (40px comfortable, 32px compact at the default text scale) and control typography. Import the shared foundation stylesheet for inherited density; granular Toolbar CSS retains the comfortable fallback. Command grouping keeps its own compact inline spacing and transparent presentation. A Toolbar does not expose an explicit size API or resize independently owned descendants. Consumers own responsive grouping or overflow and must preserve access to commands, orientation, readable labels and focus.

## Accessibility

Name the toolbar, keep commands individually named, and use disabled states rather than fake disabled styling. Arrow navigation follows orientation and direction; native button activation is preserved.

## Keyboard composition

Enhanced ports ignore composing keyboard events for component-owned commands, without canceling the input method or changing the native keyboard baseline. Ordinary keyboard interaction resumes when composition ends.
