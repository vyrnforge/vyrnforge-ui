# RangeSlider

A pair of named native range inputs for a bounded numeric interval.

## When to use

Use a range slider for minimum and maximum values of the same interval. Values are normalized to the provided minimum, maximum and positive step; neither endpoint can cross the other.

## Accessibility

Give both endpoints distinct accessible names. Each native input supports keyboard adjustment. Use startName and endName when submitting the endpoints in a form.

## Responsive layout

Both native range targets follow inherited comfortable or compact density, without changing their value or selection semantics. The paired controls retain their preferred 12rem minimum when space permits and shrink to the containing width when constrained or text is enlarged. Native track and thumb presentation remains browser-owned. Each endpoint has an explicit semantic keyboard focus outline, with system Highlight in forced colors.

## Vue event contract

The Vue root emits `update:value` with a two-number tuple `[start, end]`. Input and default values may be readonly tuples; the emitted pair is a separate requested interval.

## Value ownership

The enhanced ports deliver a separate array for a value-change request, including Elements CustomEvent details. Mutating the received array does not modify uncontrolled committed state; controlled owners remain authoritative and may accept or reject the requested value.
