export const typographyRoles = [
  'display-lg',
  'display-md',
  'display-sm',
  'heading-lg',
  'heading-md',
  'heading-sm',
  'heading-xs',
  'title-lg',
  'title-md',
  'title-sm',
  'body-lg',
  'body-md',
  'body-sm',
  'label-lg',
  'label-md',
  'label-sm',
  'caption',
  'overline',
] as const;

export type BuiltInTypographyRole = (typeof typographyRoles)[number];

/**
 * Application augmentation point for custom or disabled typography roles.
 *
 * @example
 * declare module '@vyrnforge/core/typography' {
 *   interface TypographyRoleOverrides {
 *     poster: true;
 *     heading-xs: false;
 *   }
 * }
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- declaration merging requires an initially empty interface.
export interface TypographyRoleOverrides {}

/** Legacy Text augmentation name; retained as a single shared Core contract. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- declaration merging requires an initially empty interface.
export interface TextVariantOverrides {}

type OverrideKeysWithValue<Overrides, Value extends boolean> = {
  [Key in keyof Overrides]: Overrides[Key] extends Value ? Key : never;
}[keyof Overrides];

type EnabledTypographyRoleOverrides = Extract<
  OverrideKeysWithValue<TypographyRoleOverrides, true> | OverrideKeysWithValue<TextVariantOverrides, true>,
  string
>;
type DisabledTypographyRoleOverrides = Extract<
  OverrideKeysWithValue<TypographyRoleOverrides, false> | OverrideKeysWithValue<TextVariantOverrides, false>,
  string
>;

/** Disabled roles take precedence if both augmentation interfaces specify the same role. */
export type TypographyRole = Exclude<BuiltInTypographyRole | EnabledTypographyRoleOverrides, DisabledTypographyRoleOverrides>;
