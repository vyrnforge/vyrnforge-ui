# Carousel

A collection of slides with independent previous and next controls.

## When to use

Use Carousel for a bounded sequence. Previous and next stop at collection boundaries. Hidden slides are not active preview surfaces.

## Accessibility

Name the carousel and slides. Keep navigation controls clearly named and preserve unavailable state at the boundaries. Navigation controls follow shared density, required boundaries and independent focus; unavailable controls keep their authored native/ARIA semantics and omit enabled hover feedback. Do not add automatic advancement without a separate behavior contract.

## Uncontrolled defaults

The default input initializes uncontrolled slide index once. Later consumer changes to the default input do not replace committed state; use the corresponding controlled input for external updates.

## Shared numeric contract

Index requests carry a bounded zero-based integer. Index normalization uses component-private shared source, while framework-specific collection discovery and controlled ownership remain unchanged. Vue's existing `update:index` event exposes the numeric payload, matching React and Angular. No new public subpath or interaction policy is introduced.
