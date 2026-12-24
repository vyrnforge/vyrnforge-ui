import type { TypographyRole } from '@vyrnforge/core/typography';
import type { CodeProps } from '@vyrnforge/react/code';
import type { KbdProps } from '@vyrnforge/react/kbd';
import type { TextVariant as WebVariant } from '@vyrnforge/web/text';
import type { TextVariant as ReactVariant, TextProps as ReactTextProps } from '@vyrnforge/react/text';
import type { TextVariant as AngularVariant } from '@vyrnforge/angular/text';
import type { TextVariant as VueVariant } from '@vyrnforge/vue/text';

declare module '@vyrnforge/web/text' {
  interface TextVariantOverrides {
    poster: true;
    'heading-xs': false;
  }
}

declare module '@vyrnforge/core/typography' {
  interface TypographyRoleOverrides {
    'marketing-title': true;
    'label-lg': false;
  }
}

const coreLegacy: TypographyRole = 'poster';
const newWeb: WebVariant = 'marketing-title';
const codeLegacy: CodeProps = { variant: 'poster' };
const kbdNew: KbdProps = { variant: 'marketing-title' };
// @ts-expect-error legacy declaration merges into the canonical contract.
const disabledCore: TypographyRole = 'heading-xs';
// @ts-expect-error canonical declaration merges into existing Text aliases.
const coreDisabledReact: ReactVariant = 'label-lg';
// @ts-expect-error Code and Kbd share the same disabled roles.
const disabledCode: CodeProps = { variant: 'heading-xs' };

const variants: [WebVariant, ReactVariant, AngularVariant, VueVariant] = [
  'display-lg',
  'heading-md',
  'body-md',
  'label-sm',
];

const customWeb: WebVariant = 'poster';
const customReact: ReactVariant = customWeb;
const customAngular: AngularVariant = customWeb;
const customVue: VueVariant = customWeb;

const timeProps: ReactTextProps<'time'> = {
  as: 'time',
  dateTime: '2026-11-10',
  variant: 'caption',
};

const quoteProps: ReactTextProps<'blockquote'> = {
  as: 'blockquote',
  cite: 'https://example.com/source',
  variant: 'body-lg',
};

// @ts-expect-error disabled variants are removed from the Web vocabulary.
const disabledWeb: WebVariant = 'heading-xs';
// @ts-expect-error the disabled variant is removed from React.
const disabledReact: ReactVariant = 'heading-xs';
// @ts-expect-error the disabled variant is removed from Angular.
const disabledAngular: AngularVariant = 'heading-xs';
// @ts-expect-error the disabled variant is removed from Vue.
const disabledVue: VueVariant = 'heading-xs';
// @ts-expect-error legacy unsized aliases are no longer built-in variants.
const legacyAlias: WebVariant = 'body';
// @ts-expect-error interactive elements are not Text semantic hosts.
const interactiveHost: ReactTextProps<'a'> = { as: 'a' };
// @ts-expect-error unknown variants require explicit augmentation.
const unknownReact: ReactVariant = 'marketing-hero';

void [
  coreLegacy, newWeb, codeLegacy, kbdNew, disabledCore, coreDisabledReact, disabledCode,
  variants,
  customWeb,
  customReact,
  customAngular,
  customVue,
  timeProps,
  quoteProps,
  disabledWeb,
  disabledReact,
  disabledAngular,
  disabledVue,
  legacyAlias,
  interactiveHost,
  unknownReact,
];
