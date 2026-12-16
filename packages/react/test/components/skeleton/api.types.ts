import { createElement, createRef } from 'react';
import { Skeleton, type SkeletonProps, type SkeletonShape, type SkeletonAnimation } from '@vyrnforge/react/skeleton';
import { Skeleton as RootSkeleton } from '@vyrnforge/react';

const line: SkeletonProps = { shape: 'line', animation: 'none', style: { inlineSize: '70%' } };
const block: SkeletonProps = { shape: 'block', animation: 'wave' };
const circle: SkeletonProps = { shape: 'circle', animation: 'pulse' };
const shapes: SkeletonShape[] = ['line', 'block', 'circle'];
const animations: SkeletonAnimation[] = ['wave', 'pulse', 'none'];
const ref = createRef<HTMLDivElement>();
void createElement(Skeleton, { ...line, ref });
void createElement(RootSkeleton, { ...block, ref });

// @ts-expect-error only documented placeholder geometry is supported.
const invalidShape: SkeletonProps = { shape: 'triangle' };
// @ts-expect-error only documented animation choices are supported.
const invalidAnimation: SkeletonProps = { animation: 'spin' };
// @ts-expect-error a decorative placeholder cannot contain authored content.
const content: SkeletonProps = { children: 'Loading' };
// @ts-expect-error status announcements belong to the affected region.
const liveRole: SkeletonProps = { role: 'status' };
// @ts-expect-error the placeholder owns aria-hidden.
const exposed: SkeletonProps = { 'aria-hidden': false };
// @ts-expect-error a decorative placeholder is not a focus target.
const focusable: SkeletonProps = { tabIndex: 0 };
// @ts-expect-error arbitrary HTML cannot replace placeholder content.
const html: SkeletonProps = { dangerouslySetInnerHTML: { __html: '<button>Open</button>' } };
// @ts-expect-error the ref identifies a native div, not a progress element.
void createElement(Skeleton, { ...circle, ref: createRef<HTMLProgressElement>() });

void [line, block, circle, shapes, animations, invalidShape, invalidAnimation, content, liveRole, exposed, focusable, html];
