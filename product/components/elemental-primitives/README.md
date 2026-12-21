# Elemental primitive source ownership

Elemental primitive ownership is organized by reusable responsibility families rather than by every inventory noun.

## Typography

Typography is a first-class elemental primitive family.

- `typography/text` owns general semantic-host × visual-role text treatment.
- `typography/code` owns specialized native code/pre presentation while reusing the shared typography scale.
- `typography/kbd` owns specialized native kbd/keycap presentation while reusing the shared typography scale.
- Native `mark` is an approved Text semantic host; it is not a separate product unit.
- Heading, Paragraph, Quote, Blockquote, emphasis/annotation, and textual metadata remain native semantics rather than separate runtime components.
- `data-vf-prose` supplies scoped automatic document typography; explicit Text treatment remains the opt-in override.

## Media

[Media](../media/) owns Image. [Icon](../../foundations/icon/) owns glyph rendering and accessibility. The optional glyph catalog is distributed through `@vyrnforge/icons`.

Surface, Separator, ColorSwatch, and VisuallyHidden are not standalone elemental primitive product units. Surface remains foundation visual vocabulary; native `<hr>` and context-owned parts cover separator semantics; `data-vf-visually-hidden` remains an accessibility-foundation hook in `foundation.css`; contextual swatches belong to their owning component such as ColorPicker. Structured loading placeholders are not an elemental primitive; they are one presentation inside the Loading Pattern under `product/patterns/loading/`. Future elemental primitives are proposed fresh rather than inherited from the original inventory.

Figure/List/Table/form/interactive semantics remain owned by their native structure or other owning contracts.

Private selection-mark recipes live in internal Web styling and are not public product units. The existing `@vyrnforge/web/styles/elemental-primitives.css` entrypoint is an aggregate convenience stylesheet only; it is not a component identity or Product Graph owner.
