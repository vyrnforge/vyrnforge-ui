/**
 * Backward-compatible Text vocabulary. The canonical role contract belongs to
 * the typography foundation; augmenting TextVariantOverrides remains supported.
 */
export {
  typographyRoles as textVariants,
  type BuiltInTypographyRole as BuiltInTextVariant,
  type TypographyRole as TextVariant,
  type TextVariantOverrides,
} from '@vyrnforge/core/typography';
