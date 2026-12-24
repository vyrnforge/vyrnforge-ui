import {
    Comment,
    Fragment,
    Text,
    h,
    isVNode,
    type VNode,
    type VNodeChild,
} from 'vue';

import type {
    VueActionSlots,
} from './types.js';

export interface ActionContentOptions {
    readonly loading?: boolean;
    readonly iconOnly?: boolean;
}

function normalizeContent(
    content: VNodeChild,
): VNode[] {
    if (
        content === null ||
        content === undefined ||
        typeof content === 'boolean'
    ) {
        return [];
    }

    if (Array.isArray(content)) {
        return content.flatMap(normalizeContent);
    }

    if (
        typeof content === 'string' ||
        typeof content === 'number'
    ) {
        const text = String(content);

        return text.trim() === ''
            ? []
            : [h('bdi', null, text)];
    }

    if (!isVNode(content)) {
        return [];
    }

    if (content.type === Comment) {
        return [];
    }

    if (content.type === Text) {
        const text = String(content.children ?? '');

        return text.trim() === ''
            ? []
            : [h('bdi', null, text)];
    }

    if (
        content.type === Fragment &&
        Array.isArray(content.children)
    ) {
        return content.children.flatMap(
            normalizeContent,
        );
    }

    return [content];
}

function renderLoader(): VNode {
    return h('span', {
        'data-vf-action-loader': '',
        'aria-hidden': 'true',
    });
}

export function renderActionContent(
    slots: VueActionSlots,
    options: ActionContentOptions = {},
): VNode[] {
    const {
        loading = false,
        iconOnly = false,
    } = options;

    const leading = normalizeContent(
        slots.leading?.(),
    );

    const main = normalizeContent(
        slots.default?.(),
    );

    const trailing = normalizeContent(
        slots.trailing?.(),
    );

    const hasLeading = leading.length > 0;
    const hasMain = main.length > 0;
    const hasTrailing = trailing.length > 0;

    const useLeadingLoader =
        loading &&
        hasLeading &&
        !iconOnly;

    const useCenteredLoader =
        loading &&
        !useLeadingLoader;

    const content: VNode[] = [];

    if (hasLeading) {
        content.push(
            h(
                'span',
                {
                    key: 'leading',
                    'data-vf-action-leading': '',
                },
                [
                    h(
                        'span',
                        {
                            key: 'leading-content',
                            'data-vf-action-leading-content': '',
                        },
                        leading,
                    ),

                    ...(useLeadingLoader
                        ? [renderLoader()]
                        : []),
                ],
            ),
        );
    }

    if (hasMain) {
        content.push(
            h(
                'span',
                {
                    key: 'content',
                    'data-vf-action-content': '',
                },
                main,
            ),
        );
    }

    if (hasTrailing) {
        content.push(
            h(
                'span',
                {
                    key: 'trailing',
                    'data-vf-action-trailing': '',
                },
                trailing,
            ),
        );
    }

    if (useCenteredLoader) {
        content.push(renderLoader());
    }

    return content;
}