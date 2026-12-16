import { createElement, createRef } from 'react';
import { Link, type LinkProps } from '@vyrnforge/react/link';

const props: LinkProps = { href: '/docs', target: '_self' };
const defaultProps: LinkProps = { href: '/docs' };
// @ts-expect-error Typography roles are not a Link configuration axis.
const invalid: LinkProps = { href: '/docs', textVariant: 'body-sm' };
const link: typeof Link = Link;
void createElement(Link, { ...props, ref: createRef<HTMLAnchorElement>() });
// @ts-expect-error Link has no button-style disabled contract.
const disabled: LinkProps = { href: '/docs', disabled: true };
// @ts-expect-error navigation exposes a native anchor ref.
void createElement(Link, { ...props, ref: createRef<HTMLButtonElement>() });
void disabled;
void [props, defaultProps, invalid, link];
